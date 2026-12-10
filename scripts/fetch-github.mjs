import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyRepo, extractFeatureTags } from './classifier.mjs';
import { enrichAllGroupsWithSummaries } from './summarizer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT_DIR, 'config', 'queries.json');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const SNAPSHOTS_DIR = path.join(DATA_DIR, 'snapshots');

const GITHUB_API = 'https://api.github.com/search/repositories';
const USER_AGENT = 'ai-agent-github-radar/1.1';
const UPDATE_INTERVAL_DAYS = 3;

/**
 * 获取北京时间（UTC+8）日期字符串 YYYY-MM-DD 与展示时间
 */
function getBeijingTimeInfo(date = new Date()) {
  const cstMs = date.getTime() + 8 * 3600 * 1000;
  const cst = new Date(cstMs);
  const yyyy = cst.getUTCFullYear();
  const mm = String(cst.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(cst.getUTCDate()).padStart(2, '0');
  const hh = String(cst.getUTCHours()).padStart(2, '0');
  const mi = String(cst.getUTCMinutes()).padStart(2, '0');
  return {
    dateStr: `${yyyy}-${mm}-${dd}`,
    displayCST: `${yyyy}-${mm}-${dd} ${hh}:${mi} (UTC+8)`,
  };
}

/**
 * 返回 N 天前的 YYYY-MM-DD 日期字符串
 */
function daysAgoDate(days) {
  const target = new Date(Date.now() - days * 86400 * 1000);
  return target.toISOString().slice(0, 10);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 带限流退避的 GitHub Search API 请求
 */
async function searchRepositories(queryObj, token, attempt = 1) {
  const date30d = daysAgoDate(30);
  const date120d = daysAgoDate(120);
  const finalQuery = queryObj.q
    .replaceAll('{DATE_30D}', date30d)
    .replaceAll('{DATE_120D}', date120d);

  const url = new URL(GITHUB_API);
  url.searchParams.set('q', finalQuery);
  url.searchParams.set('sort', queryObj.sort || 'stars');
  url.searchParams.set('order', queryObj.order || 'desc');
  url.searchParams.set('per_page', String(queryObj.perPage || 100));

  const headers = {
    'User-Agent': USER_AGENT,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { headers });
  if (res.status === 403 || res.status === 429) {
    if (attempt <= 2) {
      const retryAfter = Number(res.headers.get('retry-after') || 0);
      const resetEpoch = Number(res.headers.get('x-ratelimit-reset') || 0);
      let waitMs = retryAfter > 0 ? retryAfter * 1000 : 0;
      if (!waitMs && resetEpoch > 0) {
        waitMs = Math.max(5000, resetEpoch * 1000 - Date.now() + 2000);
      }
      const fallbackMs = attempt === 1 ? 25000 : 35000;
      waitMs = Math.min(Math.max(waitMs || fallbackMs, attempt === 1 ? 15000 : 30000), 65000);
      console.warn(`[限流等待] 状态码 ${res.status}，等待 ${Math.ceil(waitMs / 1000)}s 后重试 (${attempt}/2)...`);
      await sleep(waitMs);
      return searchRepositories(queryObj, token, attempt + 1);
    }
    const errText = await res.text();
    throw new Error(`GitHub API 限流或鉴权失败 (${res.status}): ${errText}`);
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub API 请求失败 (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return data.items || [];
}

/**
 * 校验仓库是否符合当前阵营（排除黑名单与同名非 AI 噪声）
 */
function isValidRepo(raw, groupConfig) {
  if (!raw || raw.archived || raw.disabled) return false;
  const fullName = (raw.full_name || '').toLowerCase();
  const desc = (raw.description || '').toLowerCase();
  const topics = (raw.topics || []).map((t) => String(t).toLowerCase());
  const combined = `${fullName} ${topics.join(' ')} ${desc}`;

  for (const pattern of groupConfig.excludePatterns || []) {
    if (combined.includes(pattern.toLowerCase())) {
      return false;
    }
  }

  const ambiguous = (groupConfig.requireAiContextForKeywords || []).some((kw) =>
    combined.includes(kw.toLowerCase()),
  );
  if (ambiguous) {
    const hasAiSignal = (groupConfig.aiSignalKeywords || []).some((sig) => {
      const s = sig.toLowerCase();
      if (s.length <= 3 && /^[a-z0-9]+$/i.test(s)) {
        return new RegExp(`(^|[^a-z0-9])${s}([^a-z0-9]|$)`, 'i').test(combined);
      }
      return combined.includes(s);
    });
    if (!hasAiSignal) {
      return false;
    }
  }

  return true;
}

/**
 * 读取早于今日的最近一份历史快照
 */
async function loadLatestPreviousSnapshot(todayStr) {
  try {
    const files = await fs.readdir(SNAPSHOTS_DIR);
    const candidates = files
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .map((f) => f.slice(0, 10))
      .filter((d) => d < todayStr)
      .sort()
      .reverse();

    if (candidates.length === 0) {
      return null;
    }

    const chosenDate = candidates[0];
    const raw = await fs.readFile(path.join(SNAPSHOTS_DIR, `${chosenDate}.json`), 'utf8');
    const parsed = JSON.parse(raw);
    return {
      date: chosenDate,
      data: parsed,
    };
  } catch {
    return null;
  }
}

/**
 * 将原始 GitHub API 仓库转换为精简统一的数据结构并计算 3 天周期增速指标
 */
function normalizeAndScoreRepo(raw, groupConfig, prevGroupMap, deltaDays) {
  const key = raw.full_name.toLowerCase();
  const createdMs = Date.parse(raw.created_at);
  const ageDays = Math.max(1, Math.floor((Date.now() - createdMs) / 86400000));
  const stars = Number(raw.stargazers_count || 0);
  const starsPerDay = Number((stars / ageDays).toFixed(2));

  const hasPrev = prevGroupMap && Object.prototype.hasOwnProperty.call(prevGroupMap, key);
  const prevStars = hasPrev ? Number(prevGroupMap[key]) : null;
  const periodDelta = hasPrev ? stars - prevStars : null;

  // 按 3 天周期归一化增星速度
  const normalizedPeriodRate =
    periodDelta !== null && deltaDays > 0
      ? Number(((periodDelta / deltaDays) * UPDATE_INTERVAL_DAYS).toFixed(1))
      : Number((starsPerDay * UPDATE_INTERVAL_DAYS).toFixed(1));

  const metricType = periodDelta !== null ? 'period_delta' : 'daily_rate';

  const baseRepo = {
    id: raw.id,
    fullName: raw.full_name,
    name: raw.name,
    owner: raw.owner?.login || raw.full_name.split('/')[0],
    avatarUrl: raw.owner?.avatar_url || '',
    htmlUrl: raw.html_url,
    description: raw.description || '暂无英文描述（请点击查看仓库主页）',
    language: raw.language || 'Unknown',
    topics: (raw.topics || []).slice(0, 6),
    stars,
    forks: Number(raw.forks_count || 0),
    openIssues: Number(raw.open_issues_count || 0),
    createdAt: raw.created_at,
    pushedAt: raw.pushed_at,
    ageDays,
    starsPerDay,
    prevStars,
    periodDelta,
    deltaDays: periodDelta !== null ? deltaDays : null,
    normalizedPeriodRate,
    metricType,
    isRecent180d: ageDays <= 180,
  };

  baseRepo.category = classifyRepo(baseRepo, groupConfig);
  baseRepo.featureTags = extractFeatureTags(baseRepo);
  return baseRepo;
}

/**
 * 计算某个阵营的 Top 20 点星榜与 Top 20 增速榜，并按功能栏目聚合
 */
function buildGroupReport(groupConfig, rawItemsMap, prevSnapshot, todayStr) {
  const prevGroupMap = prevSnapshot?.data?.groups?.[groupConfig.id] || null;
  let deltaDays = UPDATE_INTERVAL_DAYS;
  if (prevSnapshot?.date) {
    const diffMs = Date.parse(`${todayStr}T00:00:00Z`) - Date.parse(`${prevSnapshot.date}T00:00:00Z`);
    deltaDays = Math.max(1, Math.round(diffMs / 86400000));
  }

  const allScored = [];
  const snapshotPool = {};

  for (const [key, raw] of rawItemsMap.entries()) {
    if (!isValidRepo(raw, groupConfig)) continue;
    const scored = normalizeAndScoreRepo(raw, groupConfig, prevGroupMap, deltaDays);
    allScored.push(scored);
    snapshotPool[key] = scored.stars;
  }

  const topLimit = groupConfig.topLimit || 20;
  const risingLimit = groupConfig.risingLimit || 20;

  // 1. 点星最多 Top 20
  const topStars = [...allScored]
    .sort((a, b) => b.stars - a.stars || b.forks - a.forks)
    .slice(0, topLimit)
    .map((repo, idx) => ({ ...repo, rankTop: idx + 1 }));

  // 2. 点星增长速度最快 Top 20
  const positivePeriodCount = allScored.filter(
    (r) => r.periodDelta !== null && r.periodDelta > 0,
  ).length;
  const usePeriodDeltaMode = Boolean(prevGroupMap) && positivePeriodCount >= 10;

  let risingCandidates;
  if (usePeriodDeltaMode) {
    risingCandidates = [...allScored].sort(
      (a, b) =>
        b.normalizedPeriodRate - a.normalizedPeriodRate ||
        b.starsPerDay - a.starsPerDay ||
        b.stars - a.stars,
    );
  } else {
    const recent180 = allScored
      .filter((r) => r.isRecent180d)
      .sort((a, b) => b.starsPerDay - a.starsPerDay || b.stars - a.stars);
    const recentKeys = new Set(recent180.map((r) => r.fullName.toLowerCase()));
    const remaining = allScored
      .filter((r) => !recentKeys.has(r.fullName.toLowerCase()))
      .sort((a, b) => b.starsPerDay - a.starsPerDay || b.stars - a.stars);
    risingCandidates = [...recent180, ...remaining];
  }

  const fastestGrowing = risingCandidates.slice(0, risingLimit).map((repo, idx) => ({
    ...repo,
    rankRising: idx + 1,
  }));

  // 3. 合并双榜去重，标记榜单来源
  const mergedMap = new Map();
  for (const r of topStars) {
    mergedMap.set(r.fullName.toLowerCase(), {
      ...r,
      rankRising: null,
      inTop: true,
      inRising: false,
      listBadge: 'top',
    });
  }
  for (const r of fastestGrowing) {
    const key = r.fullName.toLowerCase();
    if (mergedMap.has(key)) {
      const existing = mergedMap.get(key);
      existing.rankRising = r.rankRising;
      existing.inRising = true;
      existing.listBadge = 'both';
    } else {
      mergedMap.set(key, {
        ...r,
        rankTop: null,
        inTop: false,
        inRising: true,
        listBadge: 'rising',
      });
    }
  }

  const featuredRepos = [...mergedMap.values()].sort((a, b) => {
    if (a.listBadge === 'both' && b.listBadge !== 'both') return -1;
    if (b.listBadge === 'both' && a.listBadge !== 'both') return 1;
    return b.stars - a.stars;
  });

  const categoryCatalog = [...(groupConfig.categories || []), groupConfig.fallbackCategory];
  const categoryStats = categoryCatalog.map((cat) => {
    const repos = featuredRepos.filter((r) => r.category.id === cat.id);
    return {
      id: cat.id,
      name: cat.name,
      icon: cat.icon,
      description: cat.description,
      count: repos.length,
      totalStars: repos.reduce((sum, r) => sum + r.stars, 0),
    };
  });

  return {
    report: {
      id: groupConfig.id,
      name: groupConfig.name,
      badge: groupConfig.badge,
      tagline: groupConfig.tagline,
      growthMode: usePeriodDeltaMode ? 'period_delta' : 'daily_rate',
      candidateCount: allScored.length,
      featuredCount: featuredRepos.length,
      bothCount: featuredRepos.filter((r) => r.listBadge === 'both').length,
      topStars: topStars.map((r) => r.fullName),
      fastestGrowing: fastestGrowing.map((r) => r.fullName),
      categories: categoryStats,
      repos: featuredRepos,
    },
    snapshotPool,
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN || '';
  const configRaw = await fs.readFile(CONFIG_PATH, 'utf8');
  const config = JSON.parse(configRaw);
  const { dateStr, displayCST } = getBeijingTimeInfo();

  await fs.mkdir(SNAPSHOTS_DIR, { recursive: true });
  const prevSnapshot = await loadLatestPreviousSnapshot(dateStr);

  console.log(`=== AI Agent 开源宝藏榜抓取开始 (${displayCST}) ===`);
  console.log(
    prevSnapshot
      ? `已加载历史快照基线：${prevSnapshot.date}（用于计算近几日真实涨星速度）`
      : '首次建档：暂以「日均涨星速度」评估飙升榜，3 天后自动切换为真实增星对比。',
  );
  console.log(`鉴权模式：${token ? 'GITHUB_TOKEN 已启用' : '匿名模式 (10 req/min 限流保护)'}`);

  const groupReports = {};
  const snapshotGroups = {};

  for (const groupConfig of config.groups) {
    console.log(`\n正在检索阵营 [${groupConfig.name}]...`);
    const rawItemsMap = new Map();

    for (const qObj of groupConfig.queries) {
      console.log(`  - 执行查询 [${qObj.label}]...`);
      const items = await searchRepositories(qObj, token);
      for (const item of items) {
        const key = item.full_name.toLowerCase();
        if (!rawItemsMap.has(key)) {
          rawItemsMap.set(key, item);
        }
      }
      console.log(`    命中 ${items.length} 条，当前累计去重 ${rawItemsMap.size} 条`);
      await sleep(token ? 600 : 6500);
    }

    const { report, snapshotPool } = buildGroupReport(
      groupConfig,
      rawItemsMap,
      prevSnapshot,
      dateStr,
    );

    groupReports[groupConfig.id] = report;
    snapshotGroups[groupConfig.id] = snapshotPool;
    console.log(
      `  -> [${groupConfig.name}] 过滤后有效候选 ${report.candidateCount} 个 | 最热门 ${report.topStars.length} | 飙升最快 ${report.fastestGrowing.length} | 双榜重叠 ${report.bothCount}`,
    );
  }

  // 为全部上榜项目注入大白话中文解说与上手门槛评级
  await enrichAllGroupsWithSummaries(groupReports, config.groups);

  // 保存当日快照
  const snapshotPayload = {
    date: dateStr,
    generatedAt: new Date().toISOString(),
    groups: snapshotGroups,
  };
  const snapshotPath = path.join(SNAPSHOTS_DIR, `${dateStr}.json`);
  await fs.writeFile(snapshotPath, JSON.stringify(snapshotPayload, null, 2), 'utf8');

  // 保存最新汇总数据
  const latestPayload = {
    generatedAt: new Date().toISOString(),
    generatedAtCST: displayCST,
    date: dateStr,
    updateIntervalDays: UPDATE_INTERVAL_DAYS,
    hasPrevSnapshot: Boolean(prevSnapshot),
    prevSnapshotDate: prevSnapshot?.date || null,
    scheduleDescription: '每 3 天早上 08:30 (UTC+8) 自动更新',
    groups: groupReports,
  };
  const latestPath = path.join(DATA_DIR, 'latest.json');
  await fs.writeFile(latestPath, JSON.stringify(latestPayload, null, 2), 'utf8');

  console.log(`\n抓取与中文解读完成！已写入：\n  - ${latestPath}\n  - ${snapshotPath}`);
}

main().catch((err) => {
  console.error('抓取任务失败：', err);
  process.exit(1);
});
