import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inferDifficulty } from './classifier.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const SUMMARIES_PATH = path.join(ROOT_DIR, 'data', 'zh-summaries.json');

export const DIFFICULTY_META = {
  easy: {
    code: 'easy',
    label: '🟢 拿来就用',
    hint: '几乎零代码门槛，按说明书复制粘贴或下载客户端即可直接体验',
  },
  medium: {
    code: 'medium',
    label: '🟡 简单配置',
    hint: '需要打开终端装个小工具，或按步骤填一下账号 / API Key',
  },
  hard: {
    code: 'hard',
    label: '🔴 进阶折腾',
    hint: '偏底层部署、网关服务或专业工程开发，适合有动手基础的玩家',
  },
};

/**
 * 规则兜底：当新上榜项目尚未缓存且未配置 GEMINI_API_KEY 时，自动生成大白话中文解读
 */
function buildRuleBasedSummary(repo, groupConfig) {
  const desc = (repo.description || '').trim();
  const lower = `${repo.name} ${(repo.topics || []).join(' ')} ${desc}`.toLowerCase();
  const difficulty = inferDifficulty(repo);
  const catName = repo.category?.name || '实用工具';

  // 若原始描述本身已经包含较多中文，直接提炼使用
  const cjkCount = (desc.match(/[\u4e00-\u9fff]/g) || []).length;
  if (cjkCount >= 10) {
    const clean = desc.replace(/https?:\/\/\S+/g, '').trim();
    const shortTitle = clean.length > 26 ? `${clean.slice(0, 26)}…` : clean;
    return {
      zhTitle: shortTitle || `${repo.name}（${catName}）`,
      zhSummary: clean,
      highlights: [
        `归属于「${catName}」场景`,
        `GitHub 社区已有 ${repo.stars.toLocaleString('zh-CN')} 人点赞收藏`,
        `主要基于 ${repo.language === 'Unknown' ? '文档/技能规范' : repo.language} 构建`,
      ],
      audience: `适合对「${catName}」有需求的 ${groupConfig.name} 用户`,
      difficulty,
      isStarterPick: false,
    };
  }

  // 英文项目按关键词组合生成通俗中文说明
  const traits = [];
  if (lower.includes('skill')) traits.push('即插即用的 AI 技能包');
  if (lower.includes('mcp')) traits.push('可连接外部工具的 MCP 插件');
  if (lower.includes('desktop') || lower.includes('electron') || lower.includes('gui')) traits.push('带图形界面的桌面客户端');
  if (lower.includes('proxy') || lower.includes('api') || lower.includes('gateway')) traits.push('API 接口转换或账号聚合工具');
  if (lower.includes('free')) traits.push('主打免费或省钱额度');
  if (lower.includes('video') || lower.includes('ugc')) traits.push('AI 短视频/画面创作流程');
  if (lower.includes('graph') || lower.includes('memory')) traits.push('帮 AI 记住并理清复杂项目的工具');
  if (lower.includes('awesome') || lower.includes('guide') || lower.includes('list')) traits.push('新手按图索骥的精选合集');

  const traitText = traits.length > 0 ? traits.slice(0, 2).join('与') : `${groupConfig.name} 生态实用工具`;
  const zhTitle = `${repo.name}：${traitText}`;
  const zhSummary = `这是一个围绕 ${groupConfig.name} 打造的「${catName}」项目，定位为${traitText}。目前已在 GitHub 获得 ${repo.stars.toLocaleString('zh-CN')} 个收藏，适合结合下方原版说明按需体验。`;

  return {
    zhTitle,
    zhSummary,
    highlights: [
      `所属功能场景：${catName}`,
      traits.length > 0 ? `核心定位：${traits.join('、')}` : `适用于 ${groupConfig.name} 日常提效`,
      `近期保持活跃更新（开发语言：${repo.language === 'Unknown' ? '文档/技能包' : repo.language}）`,
    ],
    audience:
      difficulty === 'easy'
        ? `适合想直接体验「${catName}」的新手玩家`
        : `适合对「${catName}」感兴趣并愿意简单配置的玩家`,
    difficulty,
    isStarterPick: false,
  };
}

/**
 * 可选：若环境变量配置了 GEMINI_API_KEY，则调用 Gemini Flash 自动把新上榜英文项目翻译为小白大白话
 */
async function generateSummariesWithGemini(missingItems, apiKey) {
  if (!apiKey || missingItems.length === 0) return {};

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const batchInput = missingItems.slice(0, 15).map((item) => ({
    fullName: item.repo.fullName,
    group: item.groupName,
    category: item.repo.category?.name,
    language: item.repo.language,
    topics: item.repo.topics,
    description: item.repo.description,
  }));

  const prompt = `你是一个擅长给技术小白讲清楚工具用途的编辑。请为以下 GitHub 开源项目分别生成通俗易懂的简体中文小白解说。
要求：
1. 返回一个 JSON 对象，key 为小写 fullName（例如 "owner/repo"）。
2. 每个项目包含：
   - "zhTitle": 12~26字大白话标题，直接说它能帮人干嘛，不要堆砌英文术语。
   - "zhSummary": 2句通俗易懂的简体中文解释，把专业词翻译成人话。
   - "highlights": 长度为3的中文短句数组，概括核心亮点。
   - "audience": 一句话说明最适合谁用。
   - "difficulty": 只能是 "easy"（拿来就用/纯技能/桌面软件）、"medium"（需要命令行简单配置）或 "hard"（自部署服务/底层工程）。
3. 只依据提供的信息客观总结，不要虚构功能。

项目列表：
${JSON.stringify(batchInput, null, 2)}`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      }),
    });
    if (!res.ok) {
      console.warn(`[自动解说] Gemini API 返回 ${res.status}，将改用本地中文规则引擎`);
      return {};
    }
    const payload = await res.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    console.warn(`[自动解说] 调用 Gemini API 失败（${err.message}），已安全回退为本地中文规则引擎`);
    return {};
  }
}

/**
 * 读取中文解说缓存库，为所有上榜仓库注入小白友好字段，并持久化新生成的缓存
 */
export async function enrichAllGroupsWithSummaries(groupReports, groupsConfig) {
  let cache = {};
  try {
    const raw = await fs.readFile(SUMMARIES_PATH, 'utf8');
    cache = JSON.parse(raw);
  } catch {
    cache = {};
  }

  const groupConfigMap = new Map(groupsConfig.map((g) => [g.id, g]));
  const missingItems = [];

  for (const [groupId, report] of Object.entries(groupReports)) {
    const gCfg = groupConfigMap.get(groupId);
    for (const repo of report.repos) {
      const key = repo.fullName.toLowerCase();
      if (!cache[key]) {
        missingItems.push({ repo, groupName: gCfg?.name || groupId, groupConfig: gCfg });
      }
    }
  }

  // 若有新增未缓存项目且配置了 GEMINI_API_KEY，先尝试用 Gemini 生成高质量中文白话解说
  let cacheDirty = false;
  if (missingItems.length > 0 && process.env.GEMINI_API_KEY) {
    console.log(`\n正在为 ${missingItems.length} 个新上榜项目生成 AI 中文小白解说...`);
    const generated = await generateSummariesWithGemini(missingItems, process.env.GEMINI_API_KEY);
    for (const item of missingItems) {
      const key = item.repo.fullName.toLowerCase();
      const g = generated[key];
      if (g && g.zhTitle && g.zhSummary) {
        cache[key] = {
          zhTitle: String(g.zhTitle),
          zhSummary: String(g.zhSummary),
          highlights: Array.isArray(g.highlights) ? g.highlights.slice(0, 3).map(String) : [],
          audience: String(g.audience || '适合希望提高效率的 AI 工具使用者'),
          difficulty: DIFFICULTY_META[g.difficulty] ? g.difficulty : inferDifficulty(item.repo),
          isStarterPick: false,
        };
        cacheDirty = true;
      }
    }
  }

  // 注入所有项目的中文解说字段（未命中 AI 的走本地中文规则兜底并缓存）
  for (const [groupId, report] of Object.entries(groupReports)) {
    const gCfg = groupConfigMap.get(groupId);
    let starterCount = 0;

    report.repos = report.repos.map((repo) => {
      const key = repo.fullName.toLowerCase();
      let entry = cache[key];
      if (!entry) {
        entry = buildRuleBasedSummary(repo, gCfg);
        cache[key] = entry;
        cacheDirty = true;
      }

      const diffCode = DIFFICULTY_META[entry.difficulty] ? entry.difficulty : inferDifficulty(repo);
      const diffMeta = DIFFICULTY_META[diffCode];
      const isStarter = Boolean(entry.isStarterPick);
      if (isStarter) starterCount++;

      return {
        ...repo,
        zhTitle: entry.zhTitle,
        zhSummary: entry.zhSummary,
        highlights: Array.isArray(entry.highlights) && entry.highlights.length > 0
          ? entry.highlights
          : [`属于「${repo.category.name}」场景`],
        audience: entry.audience || '适合对 AI 提效感兴趣的用户',
        difficulty: diffMeta.code,
        difficultyLabel: diffMeta.label,
        difficultyHint: diffMeta.hint,
        isStarterPick: isStarter,
      };
    });

    // 若该阵营新抓取后一个新手必看推荐都没有，自动按 easy + 高星补足 3 个
    if (starterCount === 0) {
      const autoPicks = [...report.repos]
        .sort((a, b) => (a.difficulty === 'easy' ? -1 : 1) - (b.difficulty === 'easy' ? -1 : 1) || b.stars - a.stars)
        .slice(0, 3);
      const pickNames = new Set(autoPicks.map((r) => r.fullName));
      report.repos = report.repos.map((r) => ({
        ...r,
        isStarterPick: pickNames.has(r.fullName),
      }));
    }
  }

  if (cacheDirty) {
    await fs.writeFile(SUMMARIES_PATH, JSON.stringify(cache, null, 2), 'utf8');
    console.log(`已增量更新中文小白解说库：${SUMMARIES_PATH}`);
  }
}
