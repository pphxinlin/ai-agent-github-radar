# AI Agent 开源宝藏榜（Antigravity/Gemini & Muse）

## 🌐 [👉 点此在线查阅宝藏榜：https://pphxinlin.github.io/ai-agent-github-radar/](https://pphxinlin.github.io/ai-agent-github-radar/)

| 想看什么 | 直达链接 |
| --- | --- |
| 🌐 在线榜单网站（每 3 天自动更新） | [pphxinlin.github.io/ai-agent-github-radar](https://pphxinlin.github.io/ai-agent-github-radar/) |
| 📊 最新一期原始数据 | [data/latest.json](data/latest.json) |
| 📖 项目中文白话解说库 | [data/zh-summaries.json](data/zh-summaries.json) |
| ⚙️ 搜索词与功能栏目配置 | [config/queries.json](config/queries.json) |
| ⏰ 每 3 天自动更新工作流 | [weekly-radar.yml](.github/workflows/weekly-radar.yml) · [运行记录](https://github.com/pphxinlin/ai-agent-github-radar/actions) |

每 **3 天**早上 **08:30 (UTC+8)** 自动在 GitHub 上精选 **Antigravity / Gemini** 与 **Muse** 两大 AI Agent 生态的：
1. **🏆 最热门 Top 20（点星最多）**
2. **🚀 飙升最快 Top 20（涨星速度最快）**

网站面向零基础新手做了全面白话化设计：提供「新手 30 秒导览与名词小词典」、每个项目的「一句话大白话标题 + 适合谁 + 🟢/🟡/🔴 上手门槛」、以及页内「📖 项目小白说明书」弹窗，自动发布至 GitHub Pages。

## 目录结构

```text
├── .github/workflows/weekly-radar.yml  # 每 3 天 08:30 定时抓取 + 构建 + 部署 Pages
├── config/queries.json                 # 两大阵营搜索词、降噪过滤与白话场景栏目
├── data/
│   ├── latest.json                     # 最新一期榜单与中文白话汇总数据
│   ├── zh-summaries.json               # 持久化中文小白解说库（自动缓存与增量扩充）
│   └── snapshots/YYYY-MM-DD.json       # 历史星标快照（用于对比近 3 天真实涨星）
├── dist/index.html                     # 自动生成的离线自包含宝藏榜网站
├── scripts/
│   ├── classifier.mjs                  # 按使用场景分类与上手门槛推断
│   ├── summarizer.mjs                  # 中文小白解说缓存与新项目自动解读引擎
│   ├── fetch-github.mjs                # GitHub Search API 抓取与 3 天增速计算
│   └── build-site.mjs                  # 静态网站生成器
└── package.json
```

## 本地运行（Node.js >= 20，零第三方依赖）

```bash
# 1. 抓取最新 GitHub 数据并补充中文解读
npm run fetch

# 2. 构建汇总网站 dist/index.html（可直接双击在浏览器打开）
npm run build

# 或一键抓取 + 构建
npm run update
```

## 开启 GitHub Pages 与每 3 天自动更新

1. 在 GitHub 新建仓库并推送本项目：
   ```bash
   git init
   git add .
   git commit -m "feat: 初始化 AI Agent 开源宝藏榜"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
   git push -u origin main
   ```
2. 进入 GitHub 仓库的 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. **（可选，强烈推荐）** 进入 **Settings → Secrets and variables → Actions**，新增一个名为 `GEMINI_API_KEY` 的 Secret，之后每 3 天有新英文项目上榜时，会自动调用 Gemini Flash 生成同样通俗的大白话中文解说并存入 `data/zh-summaries.json`（不配置也能用内置中文规则正常生成）。
4. 打开仓库的 **Actions → AI Agent GitHub Radar (Every 3 Days)**，点击 **Run workflow** 即可立即发布；此后每 3 天早上 **08:30（北京时间）** 自动运行更新。
