# SAKURAIN-TECH

<div align="center">

[![Next.js](https://img.shields.io/badge/Next.js-15.5-000000?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-20.18-339933?logo=node.js)](https://nodejs.org/)
[![EdgeOne](https://img.shields.io/badge/EdgeOne%20Pages-Deploy-0052D9?logo=tencent-qq)](https://pages.edgeone.ai/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

</div>

基于 Next.js 15 App Router 构建的个人品牌门户，部署于腾讯云 EdgeOne Pages。站点整合了技术博客、文档课程、交互式算法可视化、3D 地球实时动态、友情链接、作品集展厅等功能，采用 SSG 优先的架构；动态 API 由独立的 `sakurain-api` 服务提供。

[功能特性](#功能特性) | [技术栈](#技术栈) | [项目结构](#项目结构) | [快速开始](#快速开始) | [开发指南](#开发指南) | [构建与部署](#构建与部署) | [API 参考](#api-参考) | [性能优化](#性能优化) | [内容管理](#内容管理) | [安全](#安全) | [故障排查](#故障排查) | [贡献指南](#贡献指南) | [许可证](#许可证) | [联系方式](#联系方式)

**线上站点**: [https://sakurain.net](https://sakurain.net)

---

## 功能特性

### 内容与发布

- **博客**: 基于 Markdown 与 frontmatter 的文章，支持 KaTeX 数学公式、语法高亮、GFM 表格与 OG 图片。
- **随笔**: 带时间戳与心情标签的短内容，自动生成按月归档索引。
- **文档**: 多级文档课程与规范，通过 catch-all SSG 路由统一渲染。
- **订阅源**: 内建 RSS 2.0、Atom、JSON Feed，分别位于 `/feed.xml`、`/atom.xml`、`/feed.json`。
- **站点地图**: 通过 Next.js Metadata Route API 自动生成 `sitemap.xml` 与 `robots.txt`。

### 交互体验

- **EarthOnline**: 基于 Cesium 的 3D 地球，展示实时卫星轨道与可交互的卫星弹幕层。
- **AlgoViz**: 浏览器端算法可视化，包括图遍历、排序、网格寻路等。
- **朋友圈**: 社交订阅聚合页，支持批量刷新与卡片缓存渲染。
- **音乐播放器**: 持久化的背景音乐播放器，支持播放列表与播放状态管理。

### 架构与开发体验

- **Next.js 15 App Router**: 默认 Server Components，重交互部分以客户端岛屿形式存在。
- **SSG 优先**: 构建期预渲染约 57 个页面；动态 API 由独立的 `sakurain-api` 服务提供。
- **后端 API**: 评论、弹幕、朋友圈订阅、菜谱数据、歌词与友链由 `sakurain-api`（`https://api.sakurain.net`）提供；本仓库不包含 EdgeOne Functions。
- **静态导出**: `next.config.ts` 使用 `output: "export"` 与 `distDir: "dist"`；EdgeOne Pages 直接部署 `dist/` 目录，彻底规避 SSR Node 函数包体积限制。
- **Turbopack 构建与开发**: 开发时按需编译、冷启动快；生产构建耗时约降到 Webpack 的一半。
- **Mounted 门控模式**: 通过 `MobileContext` 与 `useMobileMounted` 统一防止水合不匹配。

---

## 技术栈

### 核心技术

| 类别 | 技术 | 版本 |
|------|------|------|
| 框架 | Next.js | 15.5.21 |
| UI 库 | React | 19.2.0 |
| 语言 | TypeScript | 5.9.3 |
| 样式 | Tailwind CSS | 3.4.17 |
| 运行时 | Node.js | 20.18.0 |
| 部署平台 | 腾讯云 EdgeOne Pages | - |

### 附加库

- **内容管线**: gray-matter、react-markdown、remark-gfm、remark-math、rehype-katex
- **3D 与图形**: Cesium（地球页按需加载）
- **动画**: framer-motion、gsap
- **UI 工具**: lucide-react、clsx、tailwind-merge、sonner
- **API 集成**: 通过 HTTPS 调用 `sakurain-api`；保留客户端 HMAC 辅助函数用于旧弹幕写请求

---

## 项目结构

```
SAKURAIN-TECH/
├── src/                              # 应用源码
│   ├── app/                          # Next.js App Router 页面与路由
│   ├── components/                   # React 组件（博客、文档、终端、算法可视化等）
│   ├── contexts/                     # React Context（主题、音乐、移动端等）
│   ├── hooks/                        # 自定义 React Hooks
│   ├── i18n/                         # 中英文词典
│   ├── lib/                          # 内容管线与客户端 API 工具
│   ├── config/                       # 站点、部署与安全配置
│   └── types/                        # 类型声明
├── content/                          # 托管内容单一可信源（博客、随笔、文档、数据、配置、简历）
├── public/                           # 静态资源（图片、音乐、字体、地图数据、生成内容）
├── scripts/                          # 构建与辅助脚本（内容同步、主题、构建、维护页、播放列表、语言统计、站点地图）
├── edgeone.json                      # EdgeOne Pages 部署配置
├── next.config.ts                    # Next.js 配置
├── package.json                      # npm 脚本与依赖
├── .env.example                      # 环境变量模板
├── README.md                         # 英文说明
└── README_zh.md                      # 中文说明
```

---

## 快速开始

### 前置要求

- **Node.js**: 20.18.0（EdgeOne Pages 构建环境固定版本）
- **npm**: 10.x 或更高
- **Git**: 任意近期版本

### 安装

```bash
# 克隆仓库
git clone https://github.com/IYeaSakura/SAKURAIN-TECH.git
cd SAKURAIN-TECH

# 安装依赖
npm install

# 复制环境变量模板
cp .env.example .env.local

# 编辑 .env.local 填入你的配置
```

### 环境变量

在项目根目录创建 `.env.local`：

```env
# 旧弹幕写请求的共享 HMAC-SHA256 签名密钥。
# 当 sakurain-api 启用签名时，使用与 API_DANMAKU_SECRET 相同的值。
# 长度至少 32 字节（64 个十六进制字符）。
# 注意：该密钥会暴露给浏览器。
API_SECRET_KEY=

# Cesium Ion 访问令牌（Ion 资产的备用方案）
NEXT_PUBLIC_CESIUM_ION_TOKEN=

```

**安全提示**: 切勿提交 `.env` 或 `.env.local`，二者均已加入 `.gitignore`。

---

## 开发指南

### 启动开发服务器

```bash
npm run dev
```

Next.js 开发服务器在 `http://localhost:3000` 启动，默认启用 Turbopack。首次访问未编译路由会有短暂编译等待，之后该路由即时响应。

### 可用脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 使用 Turbopack 启动 Next.js 开发服务器 |
| `npm run build` | 同步内容、生成主题、执行 `next build` 并应用维护页 |
| `npm run build:fast` | 仅执行 `next build`，跳过所有构建脚本 |
| `npm run generate-language-stats` | 重算首页使用的语言统计 |
| `npm run submit-sitemap` | 将生成的站点地图提交给搜索引擎 |
| `npm run start` | 启动生产预览服务器 |
| `npm run lint` | 运行 ESLint |

### 本地 API 开发

静态站点通过 `API_BASE` 调用动态 API（`https://api.sakurain.net`，定义在 `src/config/version.ts`）。评论、弹幕、订阅、菜谱、歌词和友链均由 `sakurain-api` 提供；本仓库不包含 EdgeOne Functions，也没有本地 API 路由。

> **警告**: 使用默认 `API_BASE` 时，写操作会调用生产 API 并修改线上数据。

如需联调本地后端，单独运行 `sakurain-api`，并在开发时将 `API_BASE` 指向该地址。

### 代码风格

- 启用 TypeScript 严格模式。
- ESLint 采用 Next.js 推荐配置。
- 客户端 Hooks 与浏览器 API 在条件渲染中必须通过 `mounted` 门控保护。
- 动态 API 统一由 `sakurain-api` 提供；本仓库不再新增边缘函数。

---

## 构建与部署

### 生产构建

```bash
npm run build
```

构建流程刻意保持精简，以缩短 EdgeOne Pages 的构建时间。按顺序执行以下四步，前一步成功才会继续下一步：

1. **`sync-content-to-public.js`**：将托管内容（`content/data/*`、`content/docs/*`、`content/config/*`、`content/resume/*`）复制到 `public/`，并根据 `content/docs-index.json` 生成 `public/data/docs.json`。
2. **`generate-color-themes.js`**：重新生成主题 CSS 与配置。
3. **`build-next.js`**：包装 `next build`，将静态页面与 RSS/Atom/JSON 订阅源导出到 `dist/`，并复制 EdgeOne Pages 需要的元数据。
4. **`apply-maintenance.js`**：当 `maintenance.json` 启用时写入维护页。

`build-next.js` 使用 `next build --turbopack`，不再走 Webpack 构建。本项目实测 Turbopack 构建约 60–70 秒，Webpack 约 105 秒，页面实际加载的压缩脚本体积仅增加约 5%。

音乐扫描、语言统计、站点地图提交和友链探测都不再属于生产构建，输入变化时手动执行：

- `npm run generate-playlist`：按 `public/music/` 刷新 `content/data/playlist.json`。
- `npm run generate-language-stats`：刷新 `content/data/language-stats.json`。
- `npm run submit-sitemap`：构建后提交站点地图（需配置对应 API 密钥）。
- `npm run generate-music-site`：生成独立的 `dist-music/` 镜像。

友链状态在运行时由 `sakurain-api` 提供，构建期不再探测友链；生产构建不会发起外网请求。

由于项目使用 `output: "export"`，不生成 SSR Node 函数包。动态 API 由单独部署的 `sakurain-api` 提供，不属于 Next.js 构建产物。

如需跳过脚本仅执行 `next build`：

```bash
npm run build:fast
```

### 构建阶段

| 阶段 | 说明 |
|------|------|
| 1. 内容同步 | 将 `content/` 复制到 `public/` |
| 2. 主题生成 | 重新生成主题 CSS 与配置 |
| 3. 编译与导出 | `next build` 编译并导出约 57 个静态页面到 `dist/` |
| 4. 维护页 | `maintenance.json` 启用时覆盖 HTML 为维护页 |

### EdgeOne Pages 部署

本项目部署于腾讯云 EdgeOne Pages。`edgeone.json` 关键配置：

- `buildCommand`: `npm run build`
- `outputDirectory`: `dist`
- `nodeVersion`: `20.18.0`
- Rewrites: 保留 `/feed`、`/feed/atom`、`/feed/json` 等旧别名
- Caches: `/_next/static/*`、`/image/*`、`/music/*` 长期缓存；`/data/*`、`/blog/*`、`/notes/*`、订阅源短缓存
- Headers: 为静态资源与订阅源配置安全与内容类型响应头

**KV 命名空间**: 无。本仓库不再包含 EdgeOne Functions，也不使用 EdgeOne KV 绑定；动态数据全部存放在 `sakurain-api`。

---

## API 参考

运行时 API 全部由独立的 `sakurain-api` 项目提供，地址为 `https://api.sakurain.net`；本仓库不包含 EdgeOne Functions。后端交互文档：[https://api.sakurain.net/docs](https://api.sakurain.net/docs)。

前端通过 `API_BASE`（`src/config/version.ts`）调用这些接口：

- `GET/POST /api/comments`、`DELETE /api/comments/{id}`：博客评论。
- `GET /api/danmaku/list`、`POST /api/danmaku/add`、`POST /api/danmaku/delete`：EarthOnline 弹幕。
- `GET /api/feed/get`、`GET /api/feed/batch-get`、`GET /api/feed/refresh`、`POST /api/feed/batch-refresh`：朋友圈 RSS 缓存。
- `GET /api/lyric?name=...` 或 `?url=...`：LRC 歌词代理。
- `GET /api/kitchen/recipes`、`GET /api/friends/list`、`GET /api/friends/status`：菜谱数据与友链。

这些接口的认证、校验与限流都在 `sakurain-api` 中实现。配置了 `API_SECRET_KEY` 时，旧弹幕写请求仍会携带客户端 HMAC 头（`X-Timestamp`、`X-Nonce`、`X-Signature`）；后端契约见 `sakurain-api` 的 README。

---

## 性能优化

### 优化策略

- **SSG 优先渲染**: 构建期预渲染约 57 个页面，降低内容页运行时服务器负载。
- **Turbopack 构建与开发**: 开发环境冷启动快、按需编译，生产构建也明显更快。
- **优化包导入**: `next.config.ts` 中为 `lucide-react`、`framer-motion` 配置 `optimizePackageImports`，减少打包体积。
- **自托管字体**: JetBrains Mono、VT323、Press Start 2P 等字体本地化，避免境外网络阻塞。
- **图片优化**: 尽量使用 Next.js Image 组件；大型音频文件作为静态资源提供。
- **Mounted 门控模式**: 重型客户端特效延迟到水合后执行，避免布局偏移与水合不匹配。

### 性能指标

| 指标 | 目标 |
|------|------|
| First Contentful Paint (FCP) | < 1.5s |
| Largest Contentful Paint (LCP) | < 2.5s |
| Time to Interactive (TTI) | < 3.5s |
| 构建耗时 | < 90s |
| 静态页面数量 | 约 57 |
| 动态 API 服务 | `sakurain-api`（独立部署） |

### 打包注意事项

- Cesium 运行时资产存放于 `public/cesium/`，作为静态文件提供，不打入 JavaScript 包。该目录已加入 `.gitignore`；若缺失，请从 `node_modules/cesium/Build/Cesium` 手动复制后再构建。
- Cesium 仅在地球页通过 `ssr: false` 动态导入。
- `/earth-online`、`/algo-viz` 等重交互页面标记为 dynamic，避免阻塞静态生成。

---

## 内容管理

### 内容管线

项目使用基于 `gray-matter` 与 `react-markdown` 的自定义内容管线：

- **源文件**: 博客与随笔 Markdown 分别位于 `content/blog/` 与 `content/notes/posts/`。
- **Frontmatter**: 每篇文章包含标题、日期、描述、标签与可选的 featured 标记。
- **渲染**: `react-markdown` 配合 `remark-gfm`、`remark-math`、`rehype-katex` 处理 GitHub 风格 Markdown 与 KaTeX 数学公式。
- **静态生成**: `app/blog/[slug]/page.tsx` 与 `app/docs/[[...slug]]/page.tsx` 通过 `generateStaticParams` 预渲染所有内容路径。

### 添加博客文章

1. 在 `content/blog/` 下新建 Markdown 文件。
2. 顶部添加 frontmatter：

```markdown
---
title: "文章标题"
date: "2026-07-23"
description: "简短描述"
tags: ["Next.js", "EdgeOne"]
featured: true
---
```

3. 使用 Markdown 编写正文。
4. 运行 `npm run build`，新文章将纳入 SSG 与订阅源。

### 添加随笔

1. 在 `content/notes/posts/` 下使用时间戳文件名格式 `YYYYMMDDHHMMSS.md` 创建文件。
2. 添加 frontmatter：

```markdown
---
title: "随笔标题"
date: "2026-07-23 14:30"
mood: "happy"
---
```

---

## 安全

- 运行时 API（评论、订阅、歌词、菜谱、弹幕、运维等）托管在 `sakurain-api`；本仓库只包含静态资产和客户端代码。
- 启用签名时，旧弹幕写请求使用 HMAC-SHA256 头。`API_SECRET_KEY` 必须暴露给浏览器，应将其视为公开的请求签名密钥，而不是服务端机密。
- 评论、友链申请等公开输入由 `sakurain-api` 负责校验和限流。
- 切勿提交 `.env`、`.env.local`、服务账号 JSON 或凭据。

---

## 故障排查

### 构建失败：`Cannot find module '../chunks/ssr/[turbopack]_runtime.js'`

**原因**: Turbopack 缓存过期，或旧的构建产物混在一起。

**解决**:

```bash
rm -rf .next
npm run build
```

### 开发服务器跨域警告

**原因**: Next.js 15 在通过 `127.0.0.1` 访问 `localhost` 时会发出跨域警告。

**解决**: 已在 `next.config.ts` 中配置：

```ts
allowedDevOrigins: ["localhost", "127.0.0.1"]
```

### 写 API 返回 `Invalid signature`

**原因**: `API_SECRET_KEY` 与 `sakurain-api` 的签名配置不一致，或系统时间偏差过大。

**解决**:

- 启用签名时，使用与后端部署的 `API_DANMAKU_SECRET` 相同的值。
- 校验系统时间准确。
- 检查旧弹幕请求是否携带 `X-Timestamp`、`X-Nonce`、`X-Signature` 头。



## 贡献指南

欢迎贡献。请遵循以下流程：

1. Fork 仓库。
2. 创建功能分支：`git checkout -b feature/your-feature`。
3. 按照代码风格指南进行修改。
4. 运行构建：`npm run build`。
5. 提交：`git commit -m 'feat: add new feature'`。
6. 推送：`git push origin feature/your-feature`。
7. 发起 Pull Request。

### 代码质量要求

提交 PR 前请确认：

- [ ] `npm run build` 无错误通过。
- [ ] `npm run lint` 通过，或仅引入可接受的警告。
- [ ] 新增环境变量已在 `.env.example` 与 README 中说明。
- [ ] Edge Route Handlers 包含输入校验与 KV 操作的 try-catch。
- [ ] 未提交任何密钥或 `.env` 文件。

---

## 更新日志

迁移时间线与关键决策详见 [PROGRESS.md](PROGRESS.md)。

---

## 许可证

本项目采用 MIT 许可证。详见 [LICENSE](LICENSE)。

---

## 致谢

本项目得益于以下开源项目：

- [Next.js](https://nextjs.org/) - React 框架
- [React](https://react.dev/) - UI 库
- [Tailwind CSS](https://tailwindcss.com/) - 实用优先 CSS 框架
- [Cesium](https://cesium.com/) - 3D 地球与地图
- [EdgeOne Pages](https://pages.edgeone.ai/) - 边缘部署平台

---

## 联系方式

- **作者**: Hosakii.Wayn
- **网站**: [https://sakurain.net](https://sakurain.net)
- **邮箱**: [Yae_SakuRain@outlook.com](mailto:Yae_SakuRain@outlook.com)
- **GitHub**: [https://github.com/IYeaSakura](https://github.com/IYeaSakura)
- **X**: [https://x.com/Yae_SakuRain](https://x.com/Yae_SakuRain)

---

<p align="center">
  Made by Hosakii.Wayn
</p>
