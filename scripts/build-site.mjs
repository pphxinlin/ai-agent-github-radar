import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const LATEST_PATH = path.join(ROOT_DIR, 'data', 'latest.json');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const OUTPUT_HTML = path.join(DIST_DIR, 'index.html');

function renderHtml(data) {
  // 安全转义 </script>，防止仓库描述中出现闭合标签导致页面脚本中断
  const safeJson = JSON.stringify(data).replace(/<\/script/gi, '<\\/script');

  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI Agent 开源宝藏榜 · Antigravity/Gemini & Muse</title>
  <style>
    :root {
      --bg-page: #0b0f17;
      --bg-surface: #121826;
      --bg-card: #161e2e;
      --bg-card-hover: #1d273c;
      --bg-pill: rgba(148, 163, 184, 0.12);
      --bg-inset: rgba(15, 23, 42, 0.55);
      --border-color: rgba(148, 163, 184, 0.16);
      --border-strong: rgba(148, 163, 184, 0.3);
      --text-primary: #f1f5f9;
      --text-secondary: #cbd5e1;
      --text-muted: #94a3b8;
      --accent-ag: #38bdf8;
      --accent-ag-bg: rgba(56, 189, 248, 0.14);
      --accent-muse: #c084fc;
      --accent-muse-bg: rgba(192, 132, 252, 0.14);
      --accent-green: #34d399;
      --accent-green-bg: rgba(52, 211, 153, 0.15);
      --accent-amber: #fbbf24;
      --accent-amber-bg: rgba(251, 191, 36, 0.15);
      --accent-rose: #fb7185;
      --accent-rose-bg: rgba(251, 113, 133, 0.15);
      --shadow-card: 0 8px 24px rgba(0, 0, 0, 0.28);
      --shadow-modal: 0 24px 60px rgba(0, 0, 0, 0.65);
      --radius-lg: 16px;
      --radius-md: 12px;
      --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }

    html[data-theme="light"] {
      --bg-page: #f3f6fb;
      --bg-surface: #ffffff;
      --bg-card: #ffffff;
      --bg-card-hover: #f8fafc;
      --bg-pill: rgba(15, 23, 42, 0.06);
      --bg-inset: #f1f5f9;
      --border-color: rgba(15, 23, 42, 0.1);
      --border-strong: rgba(15, 23, 42, 0.22);
      --text-primary: #0f172a;
      --text-secondary: #334155;
      --text-muted: #64748b;
      --accent-ag: #0284c7;
      --accent-ag-bg: rgba(2, 132, 199, 0.1);
      --accent-muse: #9333ea;
      --accent-muse-bg: rgba(147, 51, 234, 0.1);
      --accent-green: #059669;
      --accent-green-bg: rgba(5, 150, 105, 0.1);
      --accent-amber: #b45309;
      --accent-amber-bg: rgba(217, 119, 6, 0.12);
      --accent-rose: #e11d48;
      --accent-rose-bg: rgba(225, 29, 72, 0.1);
      --shadow-card: 0 6px 20px rgba(15, 23, 42, 0.06);
      --shadow-modal: 0 24px 60px rgba(15, 23, 42, 0.22);
    }

    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg-page);
      color: var(--text-primary);
      font-family: var(--font-sans);
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }

    a { color: inherit; text-decoration: none; }

    .container {
      max-width: 1480px;
      margin: 0 auto;
      padding: 20px 20px 72px;
    }

    /* 双栏主布局：左侧固定目录 + 右侧主内容 */
    .page-shell {
      display: flex;
      align-items: flex-start;
      gap: 22px;
    }
    .main-content {
      flex: 1;
      min-width: 0;
    }

    /* 左侧固定功能导航栏 */
    .side-nav {
      width: 252px;
      flex-shrink: 0;
      position: sticky;
      top: 18px;
      max-height: calc(100vh - 36px);
      overflow-y: auto;
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: 14px 12px;
      box-shadow: var(--shadow-card);
    }
    .side-nav::-webkit-scrollbar { width: 5px; }
    .side-nav::-webkit-scrollbar-thumb {
      background: var(--border-strong);
      border-radius: 999px;
    }
    .side-nav-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding-bottom: 10px;
      margin-bottom: 10px;
      border-bottom: 1px solid var(--border-color);
    }
    .side-nav-camp {
      font-size: 0.84rem;
      font-weight: 800;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .side-top-btn {
      cursor: pointer;
      border: 1px solid var(--border-color);
      background: var(--bg-pill);
      color: var(--text-primary);
      padding: 5px 10px;
      border-radius: 8px;
      font-size: 0.78rem;
      font-weight: 700;
      font-family: inherit;
      flex-shrink: 0;
      transition: all 0.15s ease;
    }
    .side-top-btn:hover {
      border-color: var(--accent-ag);
      background: var(--accent-ag-bg);
      color: var(--accent-ag);
    }
    .side-nav-group-title {
      font-size: 0.74rem;
      font-weight: 700;
      color: var(--text-muted);
      padding: 6px 8px 4px;
      letter-spacing: 0.02em;
    }
    .side-nav-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-bottom: 8px;
    }
    .side-nav-item {
      cursor: pointer;
      position: relative;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      width: 100%;
      text-align: left;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-secondary);
      padding: 8px 10px 8px 12px;
      border-radius: 10px;
      font-size: 0.83rem;
      font-weight: 600;
      font-family: inherit;
      transition: all 0.14s ease;
    }
    .side-nav-item:hover {
      background: var(--bg-pill);
      color: var(--text-primary);
    }
    .side-nav-item.active {
      background: var(--accent-ag-bg);
      color: var(--accent-ag);
      border-color: rgba(56, 189, 248, 0.28);
      font-weight: 700;
    }
    .side-nav-item.active::before {
      content: "";
      position: absolute;
      left: 3px;
      top: 7px;
      bottom: 7px;
      width: 3px;
      border-radius: 999px;
      background: var(--accent-ag);
    }
    .side-nav-item.muse-theme.active {
      background: var(--accent-muse-bg);
      color: var(--accent-muse);
      border-color: rgba(192, 132, 252, 0.28);
    }
    .side-nav-item.muse-theme.active::before {
      background: var(--accent-muse);
    }
    .side-nav-label {
      flex: 1;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .side-nav-count {
      font-size: 0.74rem;
      font-family: var(--font-mono);
      padding: 1px 6px;
      border-radius: 999px;
      background: var(--bg-pill);
      color: var(--text-muted);
      flex-shrink: 0;
    }
    .side-nav-item.active .side-nav-count {
      color: inherit;
      background: rgba(255, 255, 255, 0.12);
    }

    /* 平滑定位偏移 */
    .guide-box, .starter-strip, .dashboard-top, .category-section, .ranking-panel, .overview-card {
      scroll-margin-top: 18px;
    }

    /* 窄屏浮动目录与回到顶部按钮 */
    .floating-nav-actions {
      display: none;
      position: fixed;
      right: 18px;
      bottom: 20px;
      gap: 8px;
      z-index: 900;
    }
    .fab-btn {
      cursor: pointer;
      border: 1px solid var(--border-strong);
      background: var(--bg-surface);
      color: var(--text-primary);
      padding: 10px 14px;
      border-radius: 999px;
      font-size: 0.84rem;
      font-weight: 700;
      font-family: inherit;
      box-shadow: var(--shadow-modal);
    }
    .fab-btn:hover {
      border-color: var(--accent-ag);
      color: var(--accent-ag);
    }
    .mobile-drawer-backdrop {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(2, 6, 23, 0.65);
      z-index: 950;
      align-items: flex-end;
      justify-content: center;
      padding: 16px;
    }
    .mobile-drawer-backdrop.open { display: flex; }
    .mobile-drawer-panel {
      width: 100%;
      max-width: 440px;
      max-height: 75vh;
      overflow-y: auto;
      background: var(--bg-surface);
      border: 1px solid var(--border-strong);
      border-radius: 18px;
      padding: 16px;
      box-shadow: var(--shadow-modal);
    }
    @media (max-width: 1120px) {
      .side-nav { display: none; }
      .floating-nav-actions { display: flex; }
    }

    /* 顶部 Hero */
    .hero {
      position: relative;
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: 20px;
      padding: 24px 28px;
      margin-bottom: 18px;
      box-shadow: var(--shadow-card);
      overflow: hidden;
    }
    .hero::before {
      content: "";
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 8% 15%, rgba(56, 189, 248, 0.14), transparent 36%),
                  radial-gradient(circle at 92% 20%, rgba(192, 132, 252, 0.14), transparent 36%);
      pointer-events: none;
    }
    .hero-inner {
      position: relative;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      flex-wrap: wrap;
    }
    .hero-title-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .hero-logo {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: linear-gradient(135deg, #38bdf8, #a855f7);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
      color: #fff;
      box-shadow: 0 6px 16px rgba(56, 189, 248, 0.25);
    }
    h1 {
      margin: 0;
      font-size: 1.68rem;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .hero-sub {
      margin: 8px 0 0;
      color: var(--text-secondary);
      font-size: 0.96rem;
      max-width: 820px;
    }
    .hero-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 14px;
    }
    .meta-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--bg-pill);
      border: 1px solid var(--border-color);
      color: var(--text-secondary);
      font-size: 0.8rem;
      font-weight: 500;
    }
    .meta-badge.highlight {
      color: var(--accent-green);
      background: var(--accent-green-bg);
      border-color: rgba(52, 211, 153, 0.25);
    }
    .hero-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .btn {
      cursor: pointer;
      border: 1px solid var(--border-color);
      background: var(--bg-card);
      color: var(--text-primary);
      padding: 8px 14px;
      border-radius: 10px;
      font-size: 0.86rem;
      font-weight: 600;
      font-family: inherit;
      transition: all 0.16s ease;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .btn:hover {
      border-color: var(--border-strong);
      background: var(--bg-card-hover);
      transform: translateY(-1px);
    }
    .btn-primary {
      background: linear-gradient(135deg, #0284c7, #7c3aed);
      border-color: transparent;
      color: #fff;
    }
    .btn-primary:hover {
      background: linear-gradient(135deg, #0ea5e9, #8b5cf6);
      color: #fff;
    }

    /* 新手 30 秒导览卡 */
    .guide-box {
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: 16px 20px;
      margin-bottom: 18px;
      box-shadow: var(--shadow-card);
    }
    .guide-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      cursor: pointer;
      user-select: none;
    }
    .guide-title {
      font-size: 1rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .guide-toggle-hint {
      font-size: 0.82rem;
      color: var(--text-muted);
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--bg-pill);
    }
    .guide-body {
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid var(--border-color);
      display: grid;
      grid-template-columns: 1fr 1.45fr;
      gap: 16px;
    }
    .guide-body.collapsed {
      display: none;
    }
    @media (max-width: 920px) {
      .guide-body { grid-template-columns: 1fr; }
    }
    .guide-camp-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .guide-camp-item {
      background: var(--bg-inset);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      padding: 11px 14px;
      font-size: 0.87rem;
      color: var(--text-secondary);
    }
    .guide-camp-item strong {
      display: block;
      margin-bottom: 3px;
      color: var(--text-primary);
      font-size: 0.92rem;
    }
    .glossary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      gap: 9px;
    }
    .glossary-item {
      background: var(--bg-inset);
      border: 1px solid var(--border-color);
      border-radius: 10px;
      padding: 9px 12px;
      font-size: 0.82rem;
      color: var(--text-secondary);
    }
    .glossary-term {
      font-weight: 700;
      color: var(--text-primary);
      margin-bottom: 2px;
    }

    /* 主阵营 Tabs */
    .nav-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
      margin-bottom: 18px;
    }
    .agent-tabs {
      display: inline-flex;
      gap: 8px;
      padding: 5px;
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: 14px;
      flex-wrap: wrap;
    }
    .tab-btn {
      cursor: pointer;
      border: none;
      background: transparent;
      color: var(--text-muted);
      padding: 9px 16px;
      border-radius: 10px;
      font-size: 0.92rem;
      font-weight: 600;
      font-family: inherit;
      transition: all 0.16s ease;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .tab-btn:hover { color: var(--text-primary); }
    .tab-btn.active[data-tab="antigravity-gemini"] {
      background: var(--accent-ag-bg);
      color: var(--accent-ag);
      box-shadow: inset 0 0 0 1px rgba(56, 189, 248, 0.3);
    }
    .tab-btn.active[data-tab="muse"] {
      background: var(--accent-muse-bg);
      color: var(--accent-muse);
      box-shadow: inset 0 0 0 1px rgba(192, 132, 252, 0.3);
    }
    .tab-btn.active[data-tab="overview"] {
      background: var(--accent-green-bg);
      color: var(--accent-green);
      box-shadow: inset 0 0 0 1px rgba(52, 211, 153, 0.3);
    }
    .tab-count {
      font-size: 0.76rem;
      padding: 1px 7px;
      border-radius: 999px;
      background: var(--bg-pill);
      color: inherit;
    }

    .view-switcher {
      display: inline-flex;
      gap: 6px;
      padding: 4px;
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: 12px;
    }
    .view-btn {
      cursor: pointer;
      border: none;
      background: transparent;
      color: var(--text-muted);
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 600;
      font-family: inherit;
    }
    .view-btn.active {
      background: var(--bg-pill);
      color: var(--text-primary);
      box-shadow: inset 0 0 0 1px var(--border-strong);
    }

    /* 新手入门首选推荐区 */
    .starter-strip {
      background: var(--bg-surface);
      border: 1px solid rgba(52, 211, 153, 0.28);
      border-radius: var(--radius-lg);
      padding: 16px 18px;
      margin-bottom: 18px;
      box-shadow: var(--shadow-card);
    }
    .starter-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 12px;
    }
    .starter-header h2 {
      margin: 0;
      font-size: 1rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .starter-header span {
      font-size: 0.8rem;
      color: var(--text-muted);
    }
    .starter-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
    }
    @media (max-width: 900px) {
      .starter-grid { grid-template-columns: 1fr; }
    }
    .starter-card {
      cursor: pointer;
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      padding: 13px 15px;
      transition: all 0.16s ease;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 8px;
    }
    .starter-card:hover {
      border-color: var(--accent-green);
      background: var(--bg-card-hover);
      transform: translateY(-2px);
    }
    .starter-card-title {
      font-weight: 700;
      font-size: 0.94rem;
      color: var(--text-primary);
    }
    .starter-card-desc {
      font-size: 0.82rem;
      color: var(--text-secondary);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .starter-card-foot {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.78rem;
      color: var(--text-muted);
    }

    /* KPI 与分布图 */
    .dashboard-top {
      display: grid;
      grid-template-columns: 1.05fr 1.15fr;
      gap: 16px;
      margin-bottom: 18px;
    }
    @media (max-width: 980px) {
      .dashboard-top { grid-template-columns: 1fr; }
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
    }
    @media (max-width: 680px) {
      .kpi-grid { grid-template-columns: 1fr; }
    }
    .kpi-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: 15px 16px;
      box-shadow: var(--shadow-card);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 6px;
    }
    .kpi-label {
      font-size: 0.8rem;
      color: var(--text-muted);
      font-weight: 600;
    }
    .kpi-value {
      font-size: 1.3rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      word-break: break-word;
    }
    .kpi-sub {
      font-size: 0.79rem;
      color: var(--text-secondary);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .chart-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: 15px 18px;
      box-shadow: var(--shadow-card);
    }
    .chart-title {
      font-size: 0.88rem;
      font-weight: 700;
      margin-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: var(--text-primary);
    }
    .chart-title span {
      font-size: 0.78rem;
      font-weight: 500;
      color: var(--text-muted);
    }
    .chart-bars {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .chart-row {
      display: grid;
      grid-template-columns: 225px 1fr 34px;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      padding: 2px 6px;
      border-radius: 6px;
      transition: background 0.14s ease;
    }
    @media (max-width: 560px) {
      .chart-row { grid-template-columns: 145px 1fr 30px; }
    }
    .chart-row:hover {
      background: var(--bg-pill);
    }
    .chart-row-label {
      font-size: 0.81rem;
      color: var(--text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .chart-bar-track {
      height: 9px;
      border-radius: 999px;
      background: var(--bg-pill);
      overflow: hidden;
    }
    .chart-bar-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.3s ease;
    }
    .chart-row-val {
      font-size: 0.78rem;
      font-family: var(--font-mono);
      color: var(--text-secondary);
      text-align: right;
    }

    /* 筛选工具栏 */
    .filter-bar {
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: 14px 16px;
      margin-bottom: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .filter-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
    }
    .filter-row-label {
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--text-muted);
      min-width: 72px;
    }
    .search-input {
      flex: 1 1 260px;
      min-width: 200px;
      background: var(--bg-page);
      border: 1px solid var(--border-color);
      color: var(--text-primary);
      padding: 9px 13px;
      border-radius: 10px;
      font-size: 0.9rem;
      font-family: inherit;
      outline: none;
    }
    .search-input:focus {
      border-color: var(--accent-ag);
    }
    .filter-select {
      background: var(--bg-page);
      border: 1px solid var(--border-color);
      color: var(--text-primary);
      padding: 8px 12px;
      border-radius: 10px;
      font-size: 0.85rem;
      font-family: inherit;
      cursor: pointer;
    }
    .pill-group {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .filter-pill {
      cursor: pointer;
      border: 1px solid var(--border-color);
      background: transparent;
      color: var(--text-secondary);
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 0.82rem;
      font-weight: 600;
      font-family: inherit;
      transition: all 0.14s ease;
    }
    .filter-pill:hover {
      border-color: var(--border-strong);
      color: var(--text-primary);
    }
    .filter-pill.active {
      background: var(--text-primary);
      color: var(--bg-page);
      border-color: var(--text-primary);
    }

    /* 栏目锚点导航 */
    .cat-toc {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 20px;
    }
    .cat-toc-pill {
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      font-size: 0.83rem;
      font-weight: 600;
      color: var(--text-secondary);
      transition: all 0.14s ease;
    }
    .cat-toc-pill:hover, .cat-toc-pill.active {
      color: var(--text-primary);
      border-color: var(--border-strong);
      background: var(--bg-card-hover);
    }

    /* 功能栏目分区 */
    .category-section {
      margin-bottom: 28px;
    }
    .category-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--border-color);
    }
    .category-title {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0;
      font-size: 1.16rem;
      font-weight: 700;
    }
    .category-desc {
      margin: 3px 0 0;
      font-size: 0.86rem;
      color: var(--text-muted);
    }
    .category-count-badge {
      font-size: 0.8rem;
      font-weight: 600;
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--bg-pill);
      color: var(--text-secondary);
    }

    /* 小白友好项目卡片 */
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(365px, 1fr));
      gap: 14px;
    }
    @media (max-width: 500px) {
      .cards-grid { grid-template-columns: 1fr; }
    }
    .repo-card {
      cursor: pointer;
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
      box-shadow: var(--shadow-card);
      transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;
    }
    .repo-card:hover {
      transform: translateY(-2px);
      border-color: var(--accent-ag);
      background: var(--bg-card-hover);
    }
    .repo-badge-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }
    .repo-rank-group {
      display: flex;
      gap: 5px;
      flex-wrap: wrap;
    }
    .rank-tag {
      font-size: 0.74rem;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 6px;
    }
    .rank-tag.top {
      background: var(--accent-amber-bg);
      color: var(--accent-amber);
    }
    .rank-tag.rising {
      background: var(--accent-green-bg);
      color: var(--accent-green);
    }
    .rank-tag.both {
      background: var(--accent-rose-bg);
      color: var(--accent-rose);
    }
    .diff-badge {
      font-size: 0.75rem;
      font-weight: 700;
      padding: 2px 9px;
      border-radius: 999px;
      border: 1px solid transparent;
    }
    .diff-badge.easy {
      background: var(--accent-green-bg);
      color: var(--accent-green);
    }
    .diff-badge.medium {
      background: var(--accent-amber-bg);
      color: var(--accent-amber);
    }
    .diff-badge.hard {
      background: var(--accent-rose-bg);
      color: var(--accent-rose);
    }

    .repo-zh-title {
      margin: 0 0 4px;
      font-size: 1.04rem;
      font-weight: 800;
      color: var(--text-primary);
      line-height: 1.38;
    }
    .repo-sub-name {
      display: inline-block;
      font-size: 0.8rem;
      font-family: var(--font-mono);
      color: var(--text-muted);
      margin-bottom: 8px;
    }
    .repo-desc {
      margin: 0 0 10px;
      font-size: 0.88rem;
      color: var(--text-secondary);
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .audience-line {
      font-size: 0.81rem;
      color: var(--text-secondary);
      background: var(--bg-inset);
      padding: 6px 10px;
      border-radius: 8px;
      margin-bottom: 8px;
    }
    .repo-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .topic-tag {
      font-size: 0.74rem;
      padding: 2px 8px;
      border-radius: 6px;
      background: var(--bg-pill);
      color: var(--text-muted);
    }
    .topic-tag.feature {
      color: var(--accent-ag);
      background: var(--accent-ag-bg);
      font-weight: 600;
    }
    .repo-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      padding-top: 10px;
      border-top: 1px solid var(--border-color);
      font-size: 0.8rem;
      color: var(--text-muted);
    }
    .repo-metrics {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .star-pill {
      font-weight: 700;
      color: var(--text-primary);
      font-family: var(--font-mono);
    }
    .delta-pill {
      font-weight: 700;
      color: var(--accent-green);
      background: var(--accent-green-bg);
      padding: 2px 7px;
      border-radius: 6px;
      font-size: 0.76rem;
    }
    .detail-link-hint {
      font-weight: 700;
      color: var(--accent-ag);
      font-size: 0.81rem;
    }

    /* 双榜排行视图 */
    .rankings-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
    }
    @media (max-width: 1024px) {
      .rankings-grid { grid-template-columns: 1fr; }
    }
    .ranking-panel {
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: 18px;
      box-shadow: var(--shadow-card);
    }
    .ranking-panel h2 {
      margin: 0 0 14px;
      font-size: 1.08rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .rank-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .rank-item {
      cursor: pointer;
      display: grid;
      grid-template-columns: 36px 1fr auto;
      gap: 12px;
      align-items: center;
      padding: 11px 12px;
      border-radius: var(--radius-md);
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      transition: all 0.15s ease;
    }
    .rank-item:hover {
      border-color: var(--accent-ag);
      background: var(--bg-card-hover);
    }
    .rank-num {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-family: var(--font-mono);
      font-size: 0.88rem;
      background: var(--bg-pill);
      color: var(--text-muted);
    }
    .rank-num.podium-1 { background: rgba(251, 191, 36, 0.2); color: #fbbf24; }
    .rank-num.podium-2 { background: rgba(148, 163, 184, 0.22); color: #cbd5e1; }
    .rank-num.podium-3 { background: rgba(217, 119, 6, 0.22); color: #f59e0b; }
    .rank-item-main { min-width: 0; }
    .rank-item-title {
      font-weight: 700;
      font-size: 0.93rem;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .rank-item-sub {
      font-size: 0.78rem;
      color: var(--text-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .rank-item-stat {
      text-align: right;
      font-family: var(--font-mono);
      font-size: 0.84rem;
    }

    /* 总览对比视图 */
    .overview-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
    }
    @media (max-width: 920px) {
      .overview-grid { grid-template-columns: 1fr; }
    }
    .overview-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: 20px;
      box-shadow: var(--shadow-card);
    }
    .overview-card h2 {
      margin: 0 0 6px;
      font-size: 1.2rem;
    }

    /* 页内小白说明书弹窗 */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(2, 6, 23, 0.72);
      backdrop-filter: blur(4px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      z-index: 1000;
    }
    .modal-backdrop.open {
      display: flex;
    }
    .modal-dialog {
      width: 100%;
      max-width: 680px;
      max-height: 90vh;
      overflow-y: auto;
      background: var(--bg-surface);
      border: 1px solid var(--border-strong);
      border-radius: 20px;
      padding: 24px 26px;
      box-shadow: var(--shadow-modal);
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 14px;
      margin-bottom: 14px;
    }
    .modal-close {
      cursor: pointer;
      border: 1px solid var(--border-color);
      background: var(--bg-pill);
      color: var(--text-primary);
      width: 34px;
      height: 34px;
      border-radius: 10px;
      font-size: 1.1rem;
      flex-shrink: 0;
    }
    .modal-close:hover { background: var(--bg-card-hover); }
    .modal-section {
      margin-top: 14px;
      padding: 13px 15px;
      border-radius: var(--radius-md);
      background: var(--bg-inset);
      border: 1px solid var(--border-color);
    }
    .modal-section-title {
      font-size: 0.84rem;
      font-weight: 700;
      color: var(--text-muted);
      margin-bottom: 6px;
    }
    .modal-highlights {
      margin: 0;
      padding-left: 18px;
      color: var(--text-primary);
      font-size: 0.91rem;
    }
    .modal-highlights li { margin-bottom: 4px; }
    .modal-metrics {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-top: 14px;
    }
    @media (max-width: 560px) {
      .modal-metrics { grid-template-columns: repeat(2, 1fr); }
    }
    .modal-metric-box {
      background: var(--bg-inset);
      border: 1px solid var(--border-color);
      border-radius: 10px;
      padding: 9px 11px;
      text-align: center;
    }
    .modal-metric-val {
      font-weight: 800;
      font-size: 0.98rem;
      font-family: var(--font-mono);
    }
    .modal-metric-lbl {
      font-size: 0.74rem;
      color: var(--text-muted);
    }
    .modal-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 18px;
      justify-content: flex-end;
    }

    .empty-state {
      text-align: center;
      padding: 46px 20px;
      background: var(--bg-surface);
      border: 1px dashed var(--border-strong);
      border-radius: var(--radius-lg);
      color: var(--text-muted);
    }
    footer {
      margin-top: 38px;
      text-align: center;
      font-size: 0.82rem;
      color: var(--text-muted);
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="page-shell">
      <!-- 左侧固定功能导航栏 -->
      <aside class="side-nav" id="side-nav" aria-label="功能分类快捷导航"></aside>

      <div class="main-content">
        <header class="hero" id="sec-top">
      <div class="hero-inner">
        <div>
          <div class="hero-title-row">
            <span class="hero-logo">🧭</span>
            <h1>AI Agent 开源宝藏榜</h1>
          </div>
          <p class="hero-sub">
            每 3 天早上 08:30 自动精选 GitHub 上 <strong>Antigravity / Gemini</strong> 与 <strong>Muse</strong> 生态最热门 &amp; 飙升最快的前 20 个项目，用大白话帮你讲清「能干嘛、适合谁、好不好上手」。
          </p>
          <div class="hero-meta" id="hero-meta"></div>
        </div>
        <div class="hero-actions">
          <button class="btn" id="theme-toggle" type="button">☀️ 切换亮色</button>
        </div>
      </div>
    </header>

    <!-- 新手 30 秒看懂本榜单 -->
    <section class="guide-box" id="sec-guide">
      <div class="guide-header" id="guide-toggle">
        <div class="guide-title">👋 新手 30 秒看懂本榜单：这两个 Agent 分别是什么？常见英文词啥意思？</div>
        <span class="guide-toggle-hint" id="guide-toggle-hint">点击收起 ▲</span>
      </div>
      <div class="guide-body" id="guide-body">
        <div class="guide-camp-list">
          <div class="guide-camp-item">
            <strong>⚡ Antigravity / Gemini 阵营</strong>
            Google 推出的 AI 编程与全能助手工具圈。擅长写代码、做网页设计、帮 AI 理解大项目，现成的技能包和插件数量最多。
          </div>
          <div class="guide-camp-item">
            <strong>✨ Muse 阵营</strong>
            Meta Muse 生态下的个人 AI 助手与桌面端工具圈。除了写代码，它在自动做短视频、配音、桌面常驻助手、用手机遥控电脑干活上很热门。
          </div>
        </div>
        <div class="glossary-grid">
          <div class="glossary-item">
            <div class="glossary-term">🧰 Skills（技能包）</div>
            就像给 AI 装的“说明书/外挂”，装完它就会按专业套路做设计、剪视频或写代码。
          </div>
          <div class="glossary-item">
            <div class="glossary-term">🔌 MCP（插件接口）</div>
            AI 世界的通用“USB 插口”，插上就能让 AI 操控浏览器、读写文件或连数据库。
          </div>
          <div class="glossary-item">
            <div class="glossary-term">💻 CLI（命令行工具）</div>
            在电脑黑框框（终端）里直接输入命令跟 AI 对话干活，最轻量免费。
          </div>
          <div class="glossary-item">
            <div class="glossary-term">💰 API 中转 / 额度池</div>
            把多个 AI 会员或免费额度打包到一起轮流用，省钱又防额度用完断档。
          </div>
          <div class="glossary-item">
            <div class="glossary-term">★ Star / 复用（Fork）</div>
            Star 相当于“点赞收藏”，越多说明越多人用；Fork 表示“复制走二改”的次数。
          </div>
          <div class="glossary-item">
            <div class="glossary-term">🟢 上手门槛说明</div>
            🟢 拿来就用（几乎零门槛）｜🟡 简单配置（需装工具/填 Key）｜🔴 进阶折腾（需自部署）。
          </div>
        </div>
      </div>
    </section>

    <div class="nav-bar">
      <div class="agent-tabs" id="agent-tabs"></div>
      <div class="view-switcher" id="view-switcher">
        <button class="view-btn active" data-view="categories" type="button">📂 按使用场景查看</button>
        <button class="view-btn" data-view="rankings" type="button">🏆 热门/飙升 Top 20 榜</button>
      </div>
    </div>

    <main id="app-root"></main>

        <footer>
          AI Agent 开源宝藏榜 · 数据源自 GitHub Search API · 纯静态离线自包含页面 · 每 3 天早上 08:30 自动更新
        </footer>
      </div>
    </div>
  </div>

  <!-- 窄屏浮动导航与回顶按钮 -->
  <div class="floating-nav-actions">
    <button class="fab-btn" id="mobile-nav-open" type="button">📑 目录导航</button>
    <button class="fab-btn" id="mobile-back-top" type="button">⬆️ 顶部</button>
  </div>
  <div class="mobile-drawer-backdrop" id="mobile-drawer">
    <div class="mobile-drawer-panel" id="mobile-drawer-content"></div>
  </div>

  <!-- 页内小白说明书弹窗 -->
  <div class="modal-backdrop" id="detail-modal" aria-hidden="true">
    <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-header">
        <div>
          <div class="repo-rank-group" id="modal-badges" style="margin-bottom:8px;"></div>
          <h2 id="modal-title" style="margin:0;font-size:1.25rem;line-height:1.35;"></h2>
          <div id="modal-sub" style="font-family:var(--font-mono);font-size:0.84rem;color:var(--text-muted);margin-top:4px;"></div>
        </div>
        <button class="modal-close" id="modal-close-btn" type="button" title="关闭">✕</button>
      </div>

      <div class="modal-section">
        <div class="modal-section-title">💡 一句话讲清它是干嘛的</div>
        <div id="modal-summary" style="font-size:0.95rem;color:var(--text-primary);"></div>
      </div>

      <div class="modal-section">
        <div class="modal-section-title">✨ 为什么值得看（核心亮点）</div>
        <ul class="modal-highlights" id="modal-highlights"></ul>
      </div>

      <div class="modal-section">
        <div class="modal-section-title">👤 最适合谁 &amp; 上手门槛</div>
        <div id="modal-audience" style="font-size:0.9rem;color:var(--text-primary);margin-bottom:4px;"></div>
        <div id="modal-diff-hint" style="font-size:0.83rem;color:var(--text-muted);"></div>
      </div>

      <div class="modal-metrics" id="modal-metrics"></div>

      <div class="modal-section">
        <div class="modal-section-title">🌐 GitHub 原版英文介绍（供参考）</div>
        <div id="modal-raw-desc" style="font-size:0.83rem;color:var(--text-muted);"></div>
      </div>

      <div class="modal-actions">
        <button class="btn" id="modal-copy-btn" type="button">📋 复制项目链接</button>
        <a class="btn btn-primary" id="modal-github-link" href="#" target="_blank" rel="noopener noreferrer">前往 GitHub 查看项目主页 ↗</a>
      </div>
    </div>
  </div>

  <script id="radar-data" type="application/json">${safeJson}</script>
  <script>
    (function () {
      const DATA = JSON.parse(document.getElementById('radar-data').textContent);

      const state = {
        activeTab: 'antigravity-gemini',
        activeView: 'categories',
        search: '',
        language: 'all',
        listFilter: 'all',
        difficultyFilter: 'all',
        categoryFilter: 'all',
        sortBy: 'default',
      };

      const repoIndex = new Map();
      for (const gid of Object.keys(DATA.groups || {})) {
        for (const r of DATA.groups[gid].repos || []) {
          repoIndex.set(gid + '::' + r.fullName, r);
        }
      }

      function esc(str) {
        return String(str ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function formatNumber(n) {
        if (n >= 10000) return (n / 1000).toFixed(1) + 'k';
        return Number(n || 0).toLocaleString('zh-CN');
      }

      function formatGrowthBadge(repo) {
        if (repo.metricType === 'period_delta' && repo.periodDelta !== null) {
          const sign = repo.periodDelta >= 0 ? '+' : '';
          const days = repo.deltaDays || DATA.updateIntervalDays || 3;
          return '近' + days + '天 ' + sign + formatNumber(repo.periodDelta) + '★';
        }
        return '日均 +' + repo.starsPerDay + '★';
      }

      function formatDateShort(iso) {
        if (!iso) return '-';
        return String(iso).slice(0, 10);
      }

      // 主题初始化与切换
      const htmlEl = document.documentElement;
      const themeBtn = document.getElementById('theme-toggle');
      const savedTheme = localStorage.getItem('radar_theme') || 'dark';
      htmlEl.setAttribute('data-theme', savedTheme);
      themeBtn.textContent = savedTheme === 'dark' ? '☀️ 切换亮色' : '🌙 切换暗色';

      themeBtn.addEventListener('click', () => {
        const next = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        htmlEl.setAttribute('data-theme', next);
        localStorage.setItem('radar_theme', next);
        themeBtn.textContent = next === 'dark' ? '☀️ 切换亮色' : '🌙 切换暗色';
      });

      // 新手导览折叠状态
      const guideToggle = document.getElementById('guide-toggle');
      const guideBody = document.getElementById('guide-body');
      const guideHint = document.getElementById('guide-toggle-hint');
      const savedCollapsed = localStorage.getItem('radar_guide_collapsed') === '1';
      if (savedCollapsed) {
        guideBody.classList.add('collapsed');
        guideHint.textContent = '点击展开 ▼';
      }
      guideToggle.addEventListener('click', () => {
        const isCollapsed = guideBody.classList.toggle('collapsed');
        guideHint.textContent = isCollapsed ? '点击展开 ▼' : '点击收起 ▲';
        localStorage.setItem('radar_guide_collapsed', isCollapsed ? '1' : '0');
      });

      // 渲染顶部元信息
      const metaEl = document.getElementById('hero-meta');
      const modeText = DATA.hasPrevSnapshot
        ? '📈 已对比 ' + esc(DATA.prevSnapshotDate) + ' 快照，展示真实近期涨星'
        : '🚀 首次建档按日均涨星排序，3 天后自动开启「近 3 天真实涨星」对比';
      metaEl.innerHTML =
        '<span class="meta-badge">🕒 最近更新：' + esc(DATA.generatedAtCST) + '</span>' +
        '<span class="meta-badge">⏰ 更新频率：' + esc(DATA.scheduleDescription) + '</span>' +
        '<span class="meta-badge highlight">' + modeText + '</span>';

      // 页内详情弹窗控制
      const modalEl = document.getElementById('detail-modal');
      const modalCloseBtn = document.getElementById('modal-close-btn');
      const modalCopyBtn = document.getElementById('modal-copy-btn');
      let activeModalUrl = '';

      function openDetailModal(groupId, fullName) {
        const repo = repoIndex.get(groupId + '::' + fullName);
        if (!repo) return;

        let badgesHtml = '';
        if (repo.listBadge === 'both') badgesHtml += '<span class="rank-tag both">🔥 双榜推荐</span>';
        if (repo.inTop) badgesHtml += '<span class="rank-tag top">🏆 最热门 #' + repo.rankTop + '</span>';
        if (repo.inRising) badgesHtml += '<span class="rank-tag rising">🚀 飙升最快 #' + repo.rankRising + '</span>';
        badgesHtml += '<span class="diff-badge ' + esc(repo.difficulty) + '">' + esc(repo.difficultyLabel) + '</span>';

        document.getElementById('modal-badges').innerHTML = badgesHtml;
        document.getElementById('modal-title').textContent = repo.zhTitle || repo.fullName;
        document.getElementById('modal-sub').textContent =
          repo.fullName + ' · 所属场景：' + repo.category.icon + ' ' + repo.category.name;
        document.getElementById('modal-summary').textContent = repo.zhSummary || repo.description;
        document.getElementById('modal-highlights').innerHTML = (repo.highlights || [])
          .map((h) => '<li>' + esc(h) + '</li>')
          .join('');
        document.getElementById('modal-audience').textContent = repo.audience || '适合希望提高效率的 AI 工具使用者';
        document.getElementById('modal-diff-hint').textContent = '门槛说明：' + (repo.difficultyHint || '');

        document.getElementById('modal-metrics').innerHTML =
          '<div class="modal-metric-box"><div class="modal-metric-val">★ ' + formatNumber(repo.stars) + '</div><div class="modal-metric-lbl">总点赞收藏</div></div>' +
          '<div class="modal-metric-box"><div class="modal-metric-val" style="color:var(--accent-green);">' + esc(formatGrowthBadge(repo)) + '</div><div class="modal-metric-lbl">涨星速度</div></div>' +
          '<div class="modal-metric-box"><div class="modal-metric-val">' + formatNumber(repo.forks) + '</div><div class="modal-metric-lbl">被复用(Fork)</div></div>' +
          '<div class="modal-metric-box"><div class="modal-metric-val">' + formatDateShort(repo.pushedAt) + '</div><div class="modal-metric-lbl">最近更新</div></div>';

        document.getElementById('modal-raw-desc').textContent = repo.description || '无原版简介';
        activeModalUrl = repo.htmlUrl;
        document.getElementById('modal-github-link').href = repo.htmlUrl;
        modalCopyBtn.textContent = '📋 复制项目链接';

        modalEl.classList.add('open');
        modalEl.setAttribute('aria-hidden', 'false');
      }

      function closeDetailModal() {
        modalEl.classList.remove('open');
        modalEl.setAttribute('aria-hidden', 'true');
      }

      modalCloseBtn.addEventListener('click', closeDetailModal);
      modalEl.addEventListener('click', (e) => {
        if (e.target === modalEl) closeDetailModal();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalEl.classList.contains('open')) closeDetailModal();
      });
      modalCopyBtn.addEventListener('click', async () => {
        if (!activeModalUrl) return;
        try {
          await navigator.clipboard.writeText(activeModalUrl);
          modalCopyBtn.textContent = '✅ 已复制链接';
        } catch {
          modalCopyBtn.textContent = '请手动复制上方仓库名';
        }
      });

      // 渲染主 Tabs
      function renderTabs() {
        const tabsEl = document.getElementById('agent-tabs');
        const ag = DATA.groups['antigravity-gemini'];
        const muse = DATA.groups['muse'];
        const tabs = [
          { id: 'antigravity-gemini', label: '⚡ Antigravity / Gemini', count: ag ? ag.featuredCount : 0 },
          { id: 'muse', label: '✨ Muse', count: muse ? muse.featuredCount : 0 },
          { id: 'overview', label: '📊 两大阵营对比', count: (ag?.featuredCount || 0) + (muse?.featuredCount || 0) },
        ];
        tabsEl.innerHTML = tabs
          .map(
            (t) =>
              '<button class="tab-btn ' +
              (state.activeTab === t.id ? 'active' : '') +
              '" data-tab="' +
              t.id +
              '" type="button">' +
              esc(t.label) +
              '<span class="tab-count">' +
              t.count +
              '</span></button>',
          )
          .join('');

        tabsEl.querySelectorAll('.tab-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.activeTab = btn.getAttribute('data-tab');
            state.language = 'all';
            state.listFilter = 'all';
            state.difficultyFilter = 'all';
            state.categoryFilter = 'all';
            state.search = '';
            renderTabs();
            renderApp();
          });
        });

        const viewSwitcher = document.getElementById('view-switcher');
        viewSwitcher.style.display = state.activeTab === 'overview' ? 'none' : 'inline-flex';
        viewSwitcher.querySelectorAll('.view-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.getAttribute('data-view') === state.activeView);
        });
      }

      document.getElementById('view-switcher').querySelectorAll('.view-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.activeView = btn.getAttribute('data-view');
          renderTabs();
          renderApp();
        });
      });

      function renderRepoCard(repo, groupId) {
        let badges = '';
        if (repo.listBadge === 'both') badges += '<span class="rank-tag both">🔥 双榜推荐</span>';
        if (repo.inTop) badges += '<span class="rank-tag top">🏆 最热门 #' + repo.rankTop + '</span>';
        if (repo.inRising) badges += '<span class="rank-tag rising">🚀 飙升 #' + repo.rankRising + '</span>';

        const featureHtml = (repo.featureTags || [])
          .map((t) => '<span class="topic-tag feature">' + esc(t) + '</span>')
          .join('');

        return (
          '<article class="repo-card" data-group="' + esc(groupId) + '" data-repo="' + esc(repo.fullName) + '">' +
            '<div>' +
              '<div class="repo-badge-row">' +
                '<div class="repo-rank-group">' + badges + '</div>' +
                '<span class="diff-badge ' + esc(repo.difficulty) + '">' + esc(repo.difficultyLabel) + '</span>' +
              '</div>' +
              '<h3 class="repo-zh-title">' + esc(repo.zhTitle || repo.fullName) + '</h3>' +
              '<span class="repo-sub-name">' + esc(repo.fullName) + '</span>' +
              '<p class="repo-desc">' + esc(repo.zhSummary || repo.description) + '</p>' +
            '</div>' +
            '<div>' +
              '<div class="audience-line">👤 ' + esc(repo.audience || '适合对 AI 提效感兴趣的用户') + '</div>' +
              '<div class="repo-tags" style="margin-bottom:10px;">' + featureHtml + '</div>' +
              '<div class="repo-footer">' +
                '<div class="repo-metrics">' +
                  '<span class="star-pill">★ ' + formatNumber(repo.stars) + '</span>' +
                  '<span class="delta-pill">' + esc(formatGrowthBadge(repo)) + '</span>' +
                  '<span>复用 ' + formatNumber(repo.forks) + '</span>' +
                '</div>' +
                '<span class="detail-link-hint">查看说明书 →</span>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }

      function applyFilters(repos) {
        const q = state.search.trim().toLowerCase();
        let filtered = repos.filter((r) => {
          if (state.language !== 'all' && r.language !== state.language) return false;
          if (state.categoryFilter !== 'all' && r.category.id !== state.categoryFilter) return false;
          if (state.difficultyFilter !== 'all' && r.difficulty !== state.difficultyFilter) return false;
          if (state.listFilter === 'top' && !r.inTop) return false;
          if (state.listFilter === 'rising' && !r.inRising) return false;
          if (state.listFilter === 'both' && r.listBadge !== 'both') return false;
          if (q) {
            const hay = (
              (r.zhTitle || '') + ' ' + (r.zhSummary || '') + ' ' + (r.audience || '') + ' ' +
              r.fullName + ' ' + r.description + ' ' + (r.topics || []).join(' ') + ' ' + r.category.name
            ).toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        if (state.sortBy === 'stars') {
          filtered = [...filtered].sort((a, b) => b.stars - a.stars);
        } else if (state.sortBy === 'growth') {
          filtered = [...filtered].sort((a, b) => b.normalizedPeriodRate - a.normalizedPeriodRate);
        } else if (state.sortBy === 'recent') {
          filtered = [...filtered].sort((a, b) => Date.parse(b.pushedAt) - Date.parse(a.pushedAt));
        } else if (state.sortBy === 'easy') {
          const order = { easy: 0, medium: 1, hard: 2 };
          filtered = [...filtered].sort((a, b) => (order[a.difficulty] ?? 9) - (order[b.difficulty] ?? 9) || b.stars - a.stars);
        }
        return filtered;
      }

      function renderGroupDashboard(group) {
        const root = document.getElementById('app-root');
        const byFullName = new Map(group.repos.map((r) => [r.fullName, r]));
        const topChampion = byFullName.get(group.topStars[0]);
        const risingChampion = byFullName.get(group.fastestGrowing[0]);
        const accentColor = group.id === 'muse' ? 'var(--accent-muse)' : 'var(--accent-ag)';

        // 新手首选 3 个
        const starterPicks = group.repos.filter((r) => r.isStarterPick).slice(0, 3);
        const starterHtml = starterPicks.length > 0
          ? '<section class="starter-strip" id="sec-starter">' +
              '<div class="starter-header">' +
                '<h2>🌟 新手最推荐先看这 ' + starterPicks.length + ' 个</h2>' +
                '<span>不知道从哪下手？点开这几个看看就对了</span>' +
              '</div>' +
              '<div class="starter-grid">' +
                starterPicks
                  .map(
                    (r) =>
                      '<div class="starter-card" data-group="' + esc(group.id) + '" data-repo="' + esc(r.fullName) + '">' +
                        '<div>' +
                          '<div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:6px;">' +
                            '<span class="diff-badge ' + esc(r.difficulty) + '">' + esc(r.difficultyLabel) + '</span>' +
                            '<span class="star-pill" style="font-size:0.8rem;">★ ' + formatNumber(r.stars) + '</span>' +
                          '</div>' +
                          '<div class="starter-card-title">' + esc(r.zhTitle) + '</div>' +
                          '<div class="starter-card-desc">' + esc(r.zhSummary) + '</div>' +
                        '</div>' +
                        '<div class="starter-card-foot">' +
                          '<span>' + esc(r.fullName) + '</span>' +
                          '<span style="color:var(--accent-green);font-weight:700;">点击看说明 →</span>' +
                        '</div>' +
                      '</div>',
                  )
                  .join('') +
              '</div>' +
            '</section>'
          : '';

        const maxCatCount = Math.max(1, ...group.categories.map((c) => c.count));
        const chartRowsHtml = group.categories
          .filter((c) => c.count > 0)
          .map((c) => {
            const pct = Math.round((c.count / maxCatCount) * 100);
            return (
              '<div class="chart-row" data-cat-id="' + esc(c.id) + '" title="点击只看：' + esc(c.name) + '">' +
                '<div class="chart-row-label">' + esc(c.icon + ' ' + c.name) + '</div>' +
                '<div class="chart-bar-track"><div class="chart-bar-fill" style="width:' + pct + '%;background:' + accentColor + ';"></div></div>' +
                '<div class="chart-row-val">' + c.count + '</div>' +
              '</div>'
            );
          })
          .join('');

        const langs = [...new Set(group.repos.map((r) => r.language))].sort();
        const langOptions = ['<option value="all">技术语言：全部</option>']
          .concat(langs.map((l) => '<option value="' + esc(l) + '" ' + (state.language === l ? 'selected' : '') + '>' + esc(l) + '</option>'))
          .join('');

        const easyCount = group.repos.filter((r) => r.difficulty === 'easy').length;
        const mediumCount = group.repos.filter((r) => r.difficulty === 'medium').length;
        const hardCount = group.repos.filter((r) => r.difficulty === 'hard').length;

        const tocHtml =
          '<div class="cat-toc">' +
            '<button class="cat-toc-pill ' + (state.categoryFilter === 'all' ? 'active' : '') + '" data-cat="all" type="button">全部场景 (' + group.featuredCount + ')</button>' +
            group.categories
              .filter((c) => c.count > 0)
              .map(
                (c) =>
                  '<button class="cat-toc-pill ' +
                  (state.categoryFilter === c.id ? 'active' : '') +
                  '" data-cat="' +
                  esc(c.id) +
                  '" type="button">' +
                  esc(c.icon + ' ' + c.name) +
                  ' (' +
                  c.count +
                  ')</button>',
              )
              .join('') +
          '</div>';

        let bodyHtml = '';
        if (state.activeView === 'categories') {
          const filtered = applyFilters(group.repos);
          const visibleCategories = group.categories.filter((c) => c.count > 0);
          const sectionsHtml = visibleCategories
            .map((cat) => {
              const catRepos = filtered.filter((r) => r.category.id === cat.id);
              if (catRepos.length === 0) return '';
              return (
                '<section class="category-section" id="cat-' + esc(cat.id) + '">' +
                  '<div class="category-header">' +
                    '<div>' +
                      '<h2 class="category-title">' + esc(cat.icon + ' ' + cat.name) + '</h2>' +
                      '<p class="category-desc">' + esc(cat.description) + '</p>' +
                    '</div>' +
                    '<span class="category-count-badge">' + catRepos.length + ' 个项目</span>' +
                  '</div>' +
                  '<div class="cards-grid">' + catRepos.map((r) => renderRepoCard(r, group.id)).join('') + '</div>' +
                '</section>'
              );
            })
            .join('');

          bodyHtml =
            tocHtml +
            (sectionsHtml ||
              '<div class="empty-state">当前筛选条件下暂无匹配项目，可以点击「全部难度」或清空搜索词试试。</div>');
        } else {
          const renderRankColumn = (title, fullNames) => {
            const listHtml = fullNames
              .map((fn, i) => {
                const r = byFullName.get(fn);
                if (!r) return '';
                const podiumClass = i < 3 ? 'podium-' + (i + 1) : '';
                return (
                  '<div class="rank-item" data-group="' + esc(group.id) + '" data-repo="' + esc(r.fullName) + '">' +
                    '<div class="rank-num ' + podiumClass + '">' + (i + 1) + '</div>' +
                    '<div class="rank-item-main">' +
                      '<div class="rank-item-title">' + esc(r.zhTitle || r.fullName) + '</div>' +
                      '<div class="rank-item-sub">' + esc(r.fullName) + ' · ' + esc(r.difficultyLabel) + ' · ' + esc(r.category.icon + ' ' + r.category.name) + '</div>' +
                    '</div>' +
                    '<div class="rank-item-stat">' +
                      '<div class="star-pill">★ ' + formatNumber(r.stars) + '</div>' +
                      '<div style="color:var(--accent-green);font-size:0.76rem;">' + esc(formatGrowthBadge(r)) + '</div>' +
                    '</div>' +
                  '</div>'
                );
              })
              .join('');

            return (
              '<div class="ranking-panel">' +
                '<h2><span>' + title + '</span><span class="category-count-badge">Top ' + fullNames.length + '</span></h2>' +
                '<div class="rank-list">' + listHtml + '</div>' +
              '</div>'
            );
          };

          bodyHtml =
            '<div class="rankings-grid">' +
              '<div id="rank-top">' + renderRankColumn('🏆 点星最多 Top 20（最热门）', group.topStars) + '</div>' +
              '<div id="rank-rising">' + renderRankColumn('🚀 涨星最快 Top 20（最近最火）', group.fastestGrowing) + '</div>' +
            '</div>';
        }

        const filterBarHtml =
          state.activeView === 'categories'
            ? '<div class="filter-bar">' +
                '<div class="filter-row">' +
                  '<input id="search-box" class="search-input" type="search" placeholder="搜大白话功能、场景或项目名（例如：视频、设计、省钱、汉化）..." value="' + esc(state.search) + '" />' +
                  '<select id="sort-select" class="filter-select">' +
                    '<option value="default" ' + (state.sortBy === 'default' ? 'selected' : '') + '>综合推荐排序</option>' +
                    '<option value="easy" ' + (state.sortBy === 'easy' ? 'selected' : '') + '>优先看最简单上手</option>' +
                    '<option value="stars" ' + (state.sortBy === 'stars' ? 'selected' : '') + '>按点赞收藏数排序</option>' +
                    '<option value="growth" ' + (state.sortBy === 'growth' ? 'selected' : '') + '>按近期飙升速度排序</option>' +
                    '<option value="recent" ' + (state.sortBy === 'recent' ? 'selected' : '') + '>按最近更新时间排序</option>' +
                  '</select>' +
                  '<select id="lang-select" class="filter-select">' + langOptions + '</select>' +
                '</div>' +
                '<div class="filter-row">' +
                  '<span class="filter-row-label">上手难度：</span>' +
                  '<div class="pill-group">' +
                    '<button class="filter-pill ' + (state.difficultyFilter === 'all' ? 'active' : '') + '" data-diff="all" type="button">全部难度</button>' +
                    '<button class="filter-pill ' + (state.difficultyFilter === 'easy' ? 'active' : '') + '" data-diff="easy" type="button">🟢 拿来就用 (' + easyCount + ')</button>' +
                    '<button class="filter-pill ' + (state.difficultyFilter === 'medium' ? 'active' : '') + '" data-diff="medium" type="button">🟡 简单配置 (' + mediumCount + ')</button>' +
                    '<button class="filter-pill ' + (state.difficultyFilter === 'hard' ? 'active' : '') + '" data-diff="hard" type="button">🔴 进阶折腾 (' + hardCount + ')</button>' +
                  '</div>' +
                '</div>' +
                '<div class="filter-row">' +
                  '<span class="filter-row-label">榜单来源：</span>' +
                  '<div class="pill-group">' +
                    '<button class="filter-pill ' + (state.listFilter === 'all' ? 'active' : '') + '" data-list="all" type="button">全部项目</button>' +
                    '<button class="filter-pill ' + (state.listFilter === 'top' ? 'active' : '') + '" data-list="top" type="button">🏆 最热门 Top 20</button>' +
                    '<button class="filter-pill ' + (state.listFilter === 'rising' ? 'active' : '') + '" data-list="rising" type="button">🚀 飙升最快 Top 20</button>' +
                    '<button class="filter-pill ' + (state.listFilter === 'both' ? 'active' : '') + '" data-list="both" type="button">🔥 双榜推荐 (' + group.bothCount + ')</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            : '';

        root.innerHTML =
          starterHtml +
          '<section class="dashboard-top" id="sec-kpi">' +
            '<div class="kpi-grid">' +
              '<div class="kpi-card">' +
                '<div class="kpi-label">本期精选去重项目</div>' +
                '<div class="kpi-value" style="color:' + accentColor + '">' + group.featuredCount + ' 个</div>' +
                '<div class="kpi-sub">包含热门榜与飙升榜，其中 ' + group.bothCount + ' 个项目同时登上双榜</div>' +
              '</div>' +
              '<div class="kpi-card">' +
                '<div class="kpi-label">🏆 最多人收藏</div>' +
                '<div class="kpi-value">' + (topChampion ? '★ ' + formatNumber(topChampion.stars) : '-') + '</div>' +
                '<div class="kpi-sub">' + esc(topChampion ? topChampion.zhTitle : '-') + '</div>' +
              '</div>' +
              '<div class="kpi-card">' +
                '<div class="kpi-label">🚀 近期涨星最快</div>' +
                '<div class="kpi-value" style="color:var(--accent-green)">' + esc(risingChampion ? formatGrowthBadge(risingChampion) : '-') + '</div>' +
                '<div class="kpi-sub">' + esc(risingChampion ? risingChampion.zhTitle : '-') + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="chart-card">' +
              '<div class="chart-title">' + esc(group.name) + ' 场景分布一览 <span>点击条目只看该场景</span></div>' +
              '<div class="chart-bars">' + chartRowsHtml + '</div>' +
            '</div>' +
          '</section>' +
          filterBarHtml +
          bodyHtml;

        // 绑定弹窗打开事件（卡片、新手首选卡、排行榜条目）
        root.querySelectorAll('[data-repo]').forEach((el) => {
          el.addEventListener('click', () => {
            openDetailModal(el.getAttribute('data-group'), el.getAttribute('data-repo'));
          });
        });

        root.querySelectorAll('.chart-row').forEach((row) => {
          row.addEventListener('click', () => {
            const catId = row.getAttribute('data-cat-id');
            state.activeView = 'categories';
            state.categoryFilter = state.categoryFilter === catId ? 'all' : catId;
            renderTabs();
            renderApp();
          });
        });

        root.querySelectorAll('.cat-toc-pill').forEach((pill) => {
          pill.addEventListener('click', () => {
            state.categoryFilter = pill.getAttribute('data-cat');
            renderApp();
          });
        });

        const searchBox = document.getElementById('search-box');
        if (searchBox) {
          searchBox.addEventListener('input', (e) => {
            state.search = e.target.value;
            const pos = e.target.selectionStart;
            renderApp();
            const nextBox = document.getElementById('search-box');
            if (nextBox) {
              nextBox.focus();
              nextBox.setSelectionRange(pos, pos);
            }
          });
        }

        const langSelect = document.getElementById('lang-select');
        if (langSelect) {
          langSelect.addEventListener('change', (e) => {
            state.language = e.target.value;
            renderApp();
          });
        }

        const sortSelect = document.getElementById('sort-select');
        if (sortSelect) {
          sortSelect.addEventListener('change', (e) => {
            state.sortBy = e.target.value;
            renderApp();
          });
        }

        root.querySelectorAll('[data-diff]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.difficultyFilter = btn.getAttribute('data-diff');
            renderApp();
          });
        });

        root.querySelectorAll('[data-list]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.listFilter = btn.getAttribute('data-list');
            renderApp();
          });
        });
      }

      function renderOverview() {
        const root = document.getElementById('app-root');
        const ag = DATA.groups['antigravity-gemini'];
        const muse = DATA.groups['muse'];

        const renderSummaryCard = (group, accent) => {
          const map = new Map(group.repos.map((r) => [r.fullName, r]));
          const top3 = group.topStars.slice(0, 3).map((n) => map.get(n)).filter(Boolean);
          const rising3 = group.fastestGrowing.slice(0, 3).map((n) => map.get(n)).filter(Boolean);

          return (
            '<div class="overview-card" id="ov-' + esc(group.id) + '">' +
              '<h2 style="color:' + accent + '">' + esc(group.badge) + '</h2>' +
              '<p class="category-desc" style="margin-bottom:14px;">' + esc(group.tagline) + '</p>' +
              '<div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px;">' +
                '<div class="kpi-card"><div class="kpi-label">本期精选</div><div class="kpi-value">' + group.featuredCount + ' 个</div></div>' +
                '<div class="kpi-card"><div class="kpi-label">双榜推荐</div><div class="kpi-value">' + group.bothCount + ' 个</div></div>' +
                '<div class="kpi-card"><div class="kpi-label">拿来就用</div><div class="kpi-value">' + group.repos.filter((r) => r.difficulty === 'easy').length + ' 个</div></div>' +
              '</div>' +
              '<h3 style="font-size:0.95rem;margin:12px 0 8px;">🏆 最热门 Top 3（点击看白话说明）</h3>' +
              '<div class="rank-list">' +
                top3
                  .map(
                    (r, i) =>
                      '<div class="rank-item" data-group="' + esc(group.id) + '" data-repo="' + esc(r.fullName) + '">' +
                        '<div class="rank-num podium-' + (i + 1) + '">' + (i + 1) + '</div>' +
                        '<div class="rank-item-main"><div class="rank-item-title">' + esc(r.zhTitle) + '</div>' +
                        '<div class="rank-item-sub">' + esc(r.fullName) + ' · ' + esc(r.difficultyLabel) + '</div></div>' +
                        '<div class="rank-item-stat">★ ' + formatNumber(r.stars) + '</div>' +
                      '</div>',
                  )
                  .join('') +
              '</div>' +
              '<h3 style="font-size:0.95rem;margin:16px 0 8px;">🚀 飙升最快 Top 3</h3>' +
              '<div class="rank-list">' +
                rising3
                  .map(
                    (r, i) =>
                      '<div class="rank-item" data-group="' + esc(group.id) + '" data-repo="' + esc(r.fullName) + '">' +
                        '<div class="rank-num podium-' + (i + 1) + '">' + (i + 1) + '</div>' +
                        '<div class="rank-item-main"><div class="rank-item-title">' + esc(r.zhTitle) + '</div>' +
                        '<div class="rank-item-sub">' + esc(r.fullName) + ' · ' + esc(r.difficultyLabel) + '</div></div>' +
                        '<div class="rank-item-stat" style="color:var(--accent-green);">' + esc(formatGrowthBadge(r)) + '</div>' +
                      '</div>',
                  )
                  .join('') +
              '</div>' +
            '</div>'
          );
        };

        root.innerHTML =
          '<div class="overview-grid">' +
            renderSummaryCard(ag, 'var(--accent-ag)') +
            renderSummaryCard(muse, 'var(--accent-muse)') +
          '</div>';

        root.querySelectorAll('[data-repo]').forEach((el) => {
          el.addEventListener('click', () => {
            openDetailModal(el.getAttribute('data-group'), el.getAttribute('data-repo'));
          });
        });
      }

      let currentNavItems = [];

      function scrollToPageTop() {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      function buildNavItems() {
        const items = [
          { id: 'sec-guide', label: '👋 新手 30 秒导览', group: 'quick', count: null },
        ];
        if (state.activeTab === 'overview') {
          items.push(
            { id: 'ov-antigravity-gemini', label: '⚡ Antigravity / Gemini', group: 'section', count: DATA.groups['antigravity-gemini']?.featuredCount || 0 },
            { id: 'ov-muse', label: '✨ Muse 生态总览', group: 'section', count: DATA.groups['muse']?.featuredCount || 0 },
          );
          return items;
        }
        const group = DATA.groups[state.activeTab];
        if (!group) return items;

        if (group.repos.some((r) => r.isStarterPick)) {
          items.push({ id: 'sec-starter', label: '🌟 新手推荐先看', group: 'quick', count: 3 });
        }
        items.push({ id: 'sec-kpi', label: '📊 概览与场景分布', group: 'quick', count: null });

        if (state.activeView === 'categories') {
          const filtered = applyFilters(group.repos);
          for (const cat of group.categories || []) {
            if (cat.count <= 0) continue;
            const visibleCount = state.categoryFilter === 'all'
              ? filtered.filter((r) => r.category.id === cat.id).length
              : group.repos.filter((r) => r.category.id === cat.id).length;
            items.push({
              id: 'cat-' + cat.id,
              catId: cat.id,
              label: cat.icon + ' ' + cat.name,
              group: 'category',
              count: visibleCount,
            });
          }
        } else {
          items.push(
            { id: 'rank-top', label: '🏆 最热门 Top 20', group: 'category', count: group.topStars.length },
            { id: 'rank-rising', label: '🚀 飙升最快 Top 20', group: 'category', count: group.fastestGrowing.length },
          );
        }
        return items;
      }

      function renderSideNav() {
        currentNavItems = buildNavItems();
        const isMuse = state.activeTab === 'muse';
        const campTitle =
          state.activeTab === 'overview'
            ? '📊 两大阵营对比'
            : (DATA.groups[state.activeTab]?.badge || '目录导航');

        const quickItems = currentNavItems.filter((i) => i.group === 'quick');
        const mainItems = currentNavItems.filter((i) => i.group !== 'quick');

        const renderItemBtn = (item) => {
          const countHtml = item.count !== null ? '<span class="side-nav-count">' + item.count + '</span>' : '';
          return (
            '<button class="side-nav-item ' + (isMuse ? 'muse-theme' : '') + '" data-nav-target="' + esc(item.id) + '" ' +
              (item.catId ? 'data-nav-cat="' + esc(item.catId) + '" ' : '') +
              'type="button" title="' + esc(item.label) + '">' +
              '<span class="side-nav-label">' + esc(item.label) + '</span>' +
              countHtml +
            '</button>'
          );
        };

        const navHtml =
          '<div class="side-nav-head">' +
            '<span class="side-nav-camp">' + esc(campTitle) + '</span>' +
            '<button class="side-top-btn" data-back-top="1" type="button" title="回到页面最顶部">⬆️ 顶部</button>' +
          '</div>' +
          '<div class="side-nav-group-title">快捷直达</div>' +
          '<div class="side-nav-list">' + quickItems.map(renderItemBtn).join('') + '</div>' +
          '<div class="side-nav-group-title">' + (state.activeTab === 'overview' ? '阵营板块' : (state.activeView === 'categories' ? '功能分类节点' : '排行榜板块')) + '</div>' +
          '<div class="side-nav-list">' + mainItems.map(renderItemBtn).join('') + '</div>';

        const sideNavEl = document.getElementById('side-nav');
        sideNavEl.innerHTML = navHtml;
        const drawerEl = document.getElementById('mobile-drawer-content');
        if (drawerEl) drawerEl.innerHTML = navHtml;

        const bindNavEvents = (container) => {
          container.querySelectorAll('[data-back-top]').forEach((btn) => {
            btn.addEventListener('click', () => {
              document.getElementById('mobile-drawer')?.classList.remove('open');
              scrollToPageTop();
            });
          });
          container.querySelectorAll('[data-nav-target]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const targetId = btn.getAttribute('data-nav-target');
              const catId = btn.getAttribute('data-nav-cat');
              document.getElementById('mobile-drawer')?.classList.remove('open');

              // 如果当前被单栏目过滤收起了其他分类，点击侧边栏分类节点时自动切回全部场景再定位
              if (catId && state.categoryFilter !== 'all' && state.categoryFilter !== catId) {
                state.categoryFilter = 'all';
                renderApp();
              }
              const targetEl = document.getElementById(targetId);
              if (targetEl) {
                targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            });
          });
        };

        bindNavEvents(sideNavEl);
        if (drawerEl) bindNavEvents(drawerEl);
        updateActiveNavOnScroll();
      }

      function updateActiveNavOnScroll() {
        if (!currentNavItems.length) return;
        let activeId = currentNavItems[0].id;
        const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;

        if (atBottom) {
          for (let i = currentNavItems.length - 1; i >= 0; i--) {
            if (document.getElementById(currentNavItems[i].id)) {
              activeId = currentNavItems[i].id;
              break;
            }
          }
        } else {
          for (const item of currentNavItems) {
            const el = document.getElementById(item.id);
            if (!el) continue;
            const rect = el.getBoundingClientRect();
            if (rect.top <= 140) {
              activeId = item.id;
            }
          }
        }

        document.querySelectorAll('.side-nav-item[data-nav-target]').forEach((btn) => {
          const isActive = btn.getAttribute('data-nav-target') === activeId;
          btn.classList.toggle('active', isActive);
        });
      }

      let scrollTicking = false;
      window.addEventListener('scroll', () => {
        if (!scrollTicking) {
          window.requestAnimationFrame(() => {
            updateActiveNavOnScroll();
            scrollTicking = false;
          });
          scrollTicking = true;
        }
      }, { passive: true });

      document.getElementById('mobile-back-top')?.addEventListener('click', scrollToPageTop);
      const mobileDrawer = document.getElementById('mobile-drawer');
      document.getElementById('mobile-nav-open')?.addEventListener('click', () => {
        mobileDrawer?.classList.add('open');
      });
      mobileDrawer?.addEventListener('click', (e) => {
        if (e.target === mobileDrawer) mobileDrawer.classList.remove('open');
      });

      function renderApp() {
        if (state.activeTab === 'overview') {
          renderOverview();
          renderSideNav();
          return;
        }
        const group = DATA.groups[state.activeTab];
        if (!group) {
          document.getElementById('app-root').innerHTML = '<div class="empty-state">暂无该阵营数据</div>';
          renderSideNav();
          return;
        }
        renderGroupDashboard(group);
        renderSideNav();
      }

      renderTabs();
      renderApp();
    })();
  </script>
</body>
</html>`;
}

async function main() {
  const raw = await fs.readFile(LATEST_PATH, 'utf8');
  const data = JSON.parse(raw);

  await fs.mkdir(DIST_DIR, { recursive: true });
  const html = renderHtml(data);
  await fs.writeFile(OUTPUT_HTML, html, 'utf8');

  console.log(`网站构建完成：${OUTPUT_HTML} (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error('网站构建失败：', err);
  process.exit(1);
});
