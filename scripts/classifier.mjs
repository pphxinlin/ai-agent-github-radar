/**
 * 项目功能栏目分类器、特性标签与上手难度推断器
 * 根据仓库名称、Topics 与描述信息，将项目归入新手易懂的场景栏目
 */

/**
 * 判断关键词是否匹配目标文本
 * 短词（<= 3 字符）使用单词边界正则避免误命中，长词使用不区分大小写的包含匹配
 */
function matchKeyword(text, keyword) {
  if (!text || !keyword) return false;
  const kw = keyword.toLowerCase();
  if (kw.length <= 3 && /^[a-z0-9]+$/i.test(kw)) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(text);
  }
  return text.includes(kw);
}

/**
 * 为仓库提取 1~3 个高辨识度的技术特性标签
 */
export function extractFeatureTags(repo) {
  const combined = `${repo.name || ''} ${(repo.topics || []).join(' ')} ${repo.description || ''}`.toLowerCase();
  const tagRules = [
    { label: 'Skills 技能包', keywords: ['skill', 'skills', 'skill.md'] },
    { label: 'MCP 插件', keywords: ['mcp', 'model-context-protocol', 'mcp-server'] },
    { label: '命令行终端', keywords: ['cli', 'terminal', 'shell'] },
    { label: '省钱/中转代理', keywords: ['proxy', 'router', 'gateway', 'cliproxy', 'muse2api', 'free tokens', 'pool every plan'] },
    { label: '代码知识图谱', keywords: ['graph', 'codegraph', 'ast', 'knowledge'] },
    { label: '桌面客户端', keywords: ['desktop', 'electron', 'tauri', 'gui', 'app'] },
    { label: '多 AI 协作', keywords: ['multi-agent', 'swarm', 'orchestration', 'subagent', 'group chat'] },
    { label: '视频/声音创作', keywords: ['video', 'ugc', 'tts', 'voice', '3d', 'blender', 'logo'] },
    { label: '精选合集', keywords: ['awesome', 'curated', 'resources', 'archive'] },
  ];

  const tags = [];
  for (const rule of tagRules) {
    if (rule.keywords.some((kw) => matchKeyword(combined, kw))) {
      tags.push(rule.label);
      if (tags.length >= 3) break;
    }
  }
  return tags;
}

/**
 * 根据仓库特征推断默认上手门槛（当缓存中未手动指定时兜底）
 * @returns {'easy' | 'medium' | 'hard'}
 */
export function inferDifficulty(repo) {
  const name = (repo.name || '').toLowerCase();
  const desc = (repo.description || '').toLowerCase();
  const topics = (repo.topics || []).join(' ').toLowerCase();
  const lang = (repo.language || '').toLowerCase();
  const combined = `${name} ${topics} ${desc}`;

  // 偏底层部署/自托管网关/编译型基础设施
  if (
    matchKeyword(combined, 'docker') ||
    matchKeyword(combined, 'self-host') ||
    matchKeyword(combined, 'selfhost') ||
    matchKeyword(combined, 'h200') ||
    matchKeyword(combined, 'serving') ||
    matchKeyword(combined, 'reverse engineering') ||
    matchKeyword(combined, 'proxy') ||
    matchKeyword(combined, '2api') ||
    lang === 'c' ||
    lang === 'elixir'
  ) {
    return 'hard';
  }

  // 桌面软件、导航清单、纯提示词/Skills 文档包相对最易上手
  if (
    matchKeyword(combined, 'awesome') ||
    matchKeyword(combined, 'desktop') ||
    matchKeyword(combined, 'electron') ||
    matchKeyword(combined, 'guide') ||
    matchKeyword(combined, 'snapshot') ||
    matchKeyword(combined, 'archive') ||
    lang === 'unknown' ||
    lang === 'html' ||
    lang === 'markdown'
  ) {
    return 'easy';
  }

  return 'medium';
}

/**
 * 将单个仓库分配到所属阵营的最佳大白话功能栏目
 */
export function classifyRepo(repo, groupConfig) {
  const nameText = (repo.name || '').toLowerCase();
  const topicsText = (repo.topics || []).join(' ').toLowerCase();
  const descText = (repo.description || '').toLowerCase();
  const combined = `${nameText} ${topicsText} ${descText}`;

  let bestCategory = null;
  let bestScore = 0;

  for (const category of groupConfig.categories || []) {
    let score = 0;
    for (const kw of category.keywords || []) {
      if (matchKeyword(nameText, kw)) score += 3;
      if (matchKeyword(topicsText, kw)) score += 2;
      if (matchKeyword(descText, kw)) score += 1;
    }

    // 针对容易分错的典型场景增加精准纠偏加权
    if (category.id.includes('awesome')) {
      if (nameText.includes('awesome') || nameText.startsWith('everything-') || topicsText.includes('awesome-list')) {
        score += 9;
      }
      if (descText.includes('curated list') || descText.includes('unofficial archive')) {
        score += 5;
      }
    }

    if (category.id.includes('proxy')) {
      if (
        combined.includes('pool every plan') ||
        combined.includes('free tokens') ||
        combined.includes('openai-compatible') ||
        combined.includes('compatible api') ||
        combined.includes('逆向封装') ||
        combined.includes('2api') ||
        combined.includes('multi-account') && combined.includes('api')
      ) {
        score += 8;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
    }
  }

  const chosen = bestScore > 0 && bestCategory ? bestCategory : groupConfig.fallbackCategory;
  return {
    id: chosen.id,
    name: chosen.name,
    icon: chosen.icon,
    description: chosen.description,
    score: bestScore,
  };
}
