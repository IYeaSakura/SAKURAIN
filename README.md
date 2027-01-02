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

A personal brand portal built with Next.js 15 App Router, deployed on Tencent Cloud EdgeOne Pages. The site combines a technical blog, documentation courses, interactive algorithm visualizations, a 3D Earth live feed, friend links, and a portfolio studio into a single SSG-first application; dynamic APIs are served by the separate `sakurain-api` service.

[Features](#features) | [Tech Stack](#tech-stack) | [Project Structure](#project-structure) | [Getting Started](#getting-started) | [Development](#development) | [Build & Deployment](#build--deployment) | [API Reference](#api-reference) | [Security](#security) | [Troubleshooting](#troubleshooting) | [Contributing](#contributing) | [License](#license) | [Contact](#contact)

**Live Site**: [https://sakurain.net](https://sakurain.net)

---

## Features

### Content & Publishing

- **Blog**: Markdown-driven posts with frontmatter, KaTeX math, syntax highlighting, GFMs, and OG images.
- **Notes**: Short-form timestamped notes with mood tags and automatic archive indexes.
- **Docs**: Multi-level documentation courses and rules served through a catch-all SSG route.
- **Feeds**: Built-in RSS 2.0, Atom, and JSON Feed routes at `/feed.xml`, `/atom.xml`, and `/feed.json`.
- **Sitemap & Robots**: Auto-generated `sitemap.xml` and a static `public/robots.txt` gentleman's-agreement file. `scripts/submit-sitemap.js` can push URLs to Bing (primary), Baidu, and Google Search Console manually when configured.

### Interactive Experiences

- **EarthOnline**: A Cesium-powered 3D globe with live satellite orbits and an interactive danmaku layer.
- **AlgoViz**: Browser-based algorithm visualizations including graph traversal, sorting, and grid pathfinding.
- **Friends Circle**: A social feed aggregator with batch refresh and cached card rendering.
- **Music Player**: Persistent ambient music player with playlist management and playback state.

### Architecture & DX

- **Next.js 15 App Router**: Server Components by default, with client islands for heavy interactivity.
- **SSG-First**: ~57 pages prerendered at build time; dynamic APIs are served by the separate `sakurain-api` service.
- **Backend APIs**: Comments, danmaku, friends-circle feeds, kitchen data, lyrics, and friend links are served by `sakurain-api` (`https://api.sakurain.net`). This repository ships no EdgeOne Functions.
- **Static Export**: `next.config.ts` uses `output: "export"` with `distDir: "dist"`; EdgeOne Pages deploys the `dist/` directory directly, eliminating the SSR Node function package entirely.
- **Turbopack Build & Dev**: Fast cold-start dev server and a production build that completes in about half the time of Webpack on EdgeOne.
- **Mounted Gate Pattern**: Unified hydration-mismatch prevention via `MobileContext` and `useMobileMounted`.
- **Installable PWA**: A web app manifest, service worker and offline fallback make the site installable on desktop and mobile. Visited pages stay readable without a connection; the settings page shows install state and offline-cache readiness.

---

## Tech Stack

### Core Technologies

| Category | Technology | Version |
|----------|------------|---------|
| Framework | Next.js | 15.5.21 |
| UI Library | React | 19.2.0 |
| Language | TypeScript | 5.9.3 |
| Styling | Tailwind CSS | 3.4.17 |
| Runtime | Node.js | 20.18.0 |
| Deployment | Tencent Cloud EdgeOne Pages | - |

### Additional Libraries

- **Content Pipeline**: gray-matter, react-markdown, remark-gfm, remark-math, rehype-katex
- **3D & Graphics**: Cesium (lazy-loaded on the Earth page)
- **Animation**: framer-motion, gsap
- **UI Utilities**: lucide-react, clsx, tailwind-merge, sonner
- **API Integration**: sakurain-api over HTTPS; a client-side HMAC helper remains for legacy danmaku writes

### Skills Stack

The site showcases the following engineering skill groups (see `content/data/site-data.json`):

| Category | Key Skills |
|----------|------------|
| High-Performance Computing | C/C++, AVX512 SIMD, CUDA, OpenMP |
| Backend Development | Python, Go, FastAPI, Gin |
| Data Storage | ClickHouse, PostgreSQL, Redis, Kafka |
| Frontend Development | Vue3, React, TypeScript, TailwindCSS |
| Machine Learning | PyTorch, NumPy, Pandas, Scikit-learn |
| DevOps & Deployment | Docker, Kubernetes, Nginx, Linux |

---

## Project Structure

```
SAKURAIN-TECH/
├── app/                              # Next.js App Router
│   ├── layout.tsx                    # Root layout, metadata, fonts, providers
│   ├── page.tsx                      # Home page
│   ├── not-found.tsx                 # 404 page
│   ├── globals.css                   # Global styles
│   ├── sitemap.ts                    # sitemap.xml route
│   ├── robots.txt                    # static robots.txt (copied from public/)
│   ├── feed.xml/route.ts             # RSS feed route
│   ├── atom.xml/route.ts             # Atom feed route
│   ├── feed.json/route.ts            # JSON feed route
│   ├── blog/                         # Blog listing and post pages
│   │   ├── page.tsx
│   │   └── [slug]/page.tsx
│   ├── notes/                        # Notes listing page
│   ├── docs/                         # Documentation catch-all
│   │   └── [[...slug]]/page.tsx
│   ├── friends/                      # Friend links page
│   ├── friends-circle/               # Social feed page
│   ├── earth-online/                 # 3D globe page
│   ├── algo-viz/                     # Algorithm visualization page
│   ├── about/                        # About page
│   ├── studio/                       # Portfolio studio
│   ├── projects/                     # Projects showcase
│   └── resume/                       # Resume page
├── content/                          # Single source of truth for all managed content
│   ├── blog/                         # Blog post source files
│   ├── notes/posts/                  # Note source files
│   ├── docs/                         # Documentation markdown files
│   ├── data/                         # JSON data files (friends, playlist, site-data, etc.)
│   ├── config/                       # Runtime config files
│   └── resume/                       # Resume data
├── src/                              # Application source
│   ├── components/                   # React components
│   ├── contexts/                     # React contexts (MobileContext, etc.)
│   ├── hooks/                        # Custom React hooks
│   ├── lib/                          # Utility libraries
│   │   ├── content/                  # gray-matter content pipeline
│   │   ├── api/                      # Client helpers for sakurain-api endpoints
│   │   └── api-auth.ts               # Client-side HMAC signer
│   └── config/                       # Auto-generated deployment config
├── public/                           # Static assets
│   ├── blog/                         # Public blog assets (posts are generated from content/)
│   ├── docs/                         # Static docs files (generated from content/)
│   ├── image/                        # Site images
│   ├── music/                        # Audio files
│   ├── fonts/                        # Self-hosted fonts
│   ├── map-data/                     # GeoJSON map data
│   ├── data/                         # JSON data files (generated from content/)
│   ├── config/                       # Runtime config files (generated from content/)
│   ├── resume/                       # Resume data (generated from content/)
│   └── cesium/                       # Generated Cesium runtime assets (gitignored)
├── scripts/                          # Build and auxiliary scripts
│   ├── generate-playlist.js          # Scan music files and build playlist.json (use --static-site for dist-music)
│   ├── calculate-language-stats.js    # Refresh the home-page language statistics
│   ├── sync-content-to-public.js     # Copy managed content from content/ to public/
│   ├── generate-color-themes.js      # Regenerate theme CSS from color-themes.json
│   ├── build-next.js                 # Wrapped next build for EdgeOne Pages
│   ├── apply-maintenance.js          # Apply the maintenance gate when enabled
│   └── submit-sitemap.js             # Multi-engine sitemap submission
├── edgeone.json                      # EdgeOne Pages deployment config
├── next.config.ts                    # Next.js configuration
├── postcss.config.mjs                # PostCSS configuration
├── eslint.config.mjs                 # ESLint configuration
├── package.json                      # npm scripts and dependencies
├── .env.example                      # Environment variable template
└── README.md                         # This file
```

---

## Getting Started

### Prerequisites

- **Node.js**: 20.18.0 (managed by EdgeOne Pages build environment)
- **npm**: 10.x or higher
- **Git**: any recent version

### Installation

```bash
# Clone the repository
git clone https://github.com/IYeaSakura/SAKURAIN-TECH.git
cd SAKURAIN-TECH

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Edit .env.local with your configuration
```

### Environment Variables

Create `.env.local` in the project root:

```env
# Shared HMAC-SHA256 signing key for legacy danmaku write requests.
# Use the same value as sakurain-api's API_DANMAKU_SECRET when signing is
# enabled there. Must be at least 32 bytes (64 hex characters).
# NOTE: this is exposed to the browser.
API_SECRET_KEY=

# Cesium Ion access token (optional fallback for Ion assets)
NEXT_PUBLIC_CESIUM_ION_TOKEN=

# Search engine sitemap submission tokens (optional).
# BING_API_KEY: Bing Webmaster URL Submission API key (primary engine).
# BAIDU_PUSH_TOKEN: Baidu ordinary push token.
# GOOGLE_SERVICE_ACCOUNT_JSON: Google service-account JSON for Search Console API.
# SEARCH_ENGINE_SUBMIT: Comma-separated engine list (default: bing,baidu).
BING_API_KEY=
BAIDU_PUSH_TOKEN=
GOOGLE_SERVICE_ACCOUNT_JSON=
SEARCH_ENGINE_SUBMIT=bing,baidu
```

**Security Note**: Never commit `.env`, `.env.local`, or service-account JSON. They are listed in `.gitignore`.

---

## Development

### Start Development Server

```bash
npm run dev
```

The Next.js dev server starts at `http://localhost:3000` with Turbopack enabled. The first visit to an uncompiled route incurs a short compilation delay; subsequent visits are instant.

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Next.js dev server with Turbopack |
| `npm run build` | Sync content, regenerate themes, run `next build`, apply maintenance |
| `npm run build:fast` | Run `next build` only, skipping all build scripts |
| `npm run generate-language-stats` | Recompute the home-page language statistics |
| `npm run submit-sitemap` | Submit the generated sitemap to configured search engines |
| `npm run generate-playlist` | Scan `public/music/` and generate `content/data/playlist.json` (no `dist-music`) |
| `npm run generate-music-site` | Manually generate the standalone media mirror at `dist-music/` |
| `npm run start` | Start production preview server |
| `npm run lint` | Run ESLint |

### Local API Development

The static site calls dynamic APIs at `API_BASE` (`https://api.sakurain.net`, defined in `src/config/version.ts`). Comments, danmaku, feeds, kitchen data, lyrics, and friend links are all served by `sakurain-api`; this repository contains no EdgeOne Functions and no local API routes.

> **Warning**: With the default `API_BASE`, write operations hit the production API and modify live data.

To test against a local backend, run `sakurain-api` separately and point `API_BASE` at it during development.

### Code Style

- TypeScript strict mode is enabled.
- ESLint uses the Next.js recommended config.
- Client-side hooks and browser APIs must be guarded by the `mounted` gate when used in conditional rendering.

---

## Build & Deployment

### Production Build

```bash
npm run build
```

The build workflow is deliberately small so EdgeOne Pages builds stay fast. It runs six steps in order; each must succeed before the next one starts:

1. **`sync-content-to-public.js`**: Copies managed content (`content/data/*`, `content/docs/*`, `content/config/*`, `content/resume/*`) into `public/`, and generates `public/data/docs.json` from `content/docs-index.json`.
2. **`generate-color-themes.js`**: Regenerates the color-theme CSS and configuration files.
3. **`build-next.js`**: Wraps `next build` with extra heap memory, exports static pages and feeds to `dist/`, and copies required metadata files for EdgeOne Pages.
4. **`apply-maintenance.js`**: Applies the maintenance gate when `maintenance.json` is enabled.
5. **`trim-static-content.js`**: Drops static content copies that the API now serves.
6. **`finalize-pwa.js`**: Injects the Next.js `BUILD_ID` into `dist/sw.js` as the cache version, so a new deployment invalidates old caches automatically.

`build-next.js` runs `next build --turbopack` rather than the Webpack build. On this project the Turbopack build takes roughly 60–70 seconds instead of 105 seconds, and the actual compressed script payload per page is only about 5% larger.

Music scanning, language statistics, sitemap submission, and friend-link probing are not part of the production build. Run them manually when their inputs change:

- `npm run generate-playlist` — refresh `content/data/playlist.json` from `public/music/`.
- `npm run generate-language-stats` — refresh `content/data/language-stats.json`.
- `npm run submit-sitemap` — push the sitemap after a build, when the relevant API keys are configured.
- `npm run generate-music-site` — build the standalone `dist-music/` mirror.

Friend-link status is served by `sakurain-api` at runtime; the site no longer probes friend links during builds. The production build performs no outbound network requests.

Because the project uses `output: "export"`, there is no SSR Node function package. Dynamic APIs are served by the separately deployed `sakurain-api` service and are not part of the Next.js build output.

To skip the scripts and run only `next build`:

```bash
npm run build:fast
```

### Build Stages

| Stage | Description |
|-------|-------------|
| 1. Content Sync | Copy `content/` to `public/` |
| 2. Color Themes | Regenerate theme CSS and config |
| 3. Compile & Export | `next build` compiles and exports ~57 static pages to `dist/` |
| 4. Maintenance Gate | If `maintenance.json` is enabled, overwrite every HTML page with the maintenance notice |
| 5. Content Trim | Remove API-backed JSON copies from `dist/` |
| 6. PWA Finalize | Stamp the build ID into the service worker cache version |

### EdgeOne Pages Deployment

The project is deployed to Tencent Cloud EdgeOne Pages. Key configuration in `edgeone.json`:

- `buildCommand`: `npm run build`
- `outputDirectory`: `dist`
- `nodeVersion`: `20.18.0`
- Rewrites: legacy `/feed`, `/feed/atom`, `/feed/json` aliases
- Caches: long-term caching for `/_next/static/*`, `/image/*`, `/music/*`; short TTL for `/data/*`, `/blog/*`, `/notes/*`, feeds
- Headers: security and content-type headers for static assets and feeds

The service worker is served from `/sw.js` at the origin root, so it can control every route. PWA installation requires HTTPS (or `localhost` during development); `npm run dev` deliberately skips worker registration so local changes are never hidden by a stale cache.

**KV Namespaces**: None. This repository no longer contains EdgeOne Functions or uses EdgeOne KV bindings; all dynamic data lives in `sakurain-api`.

### Maintenance Mode

`maintenance.json` at the repo root controls the site-wide maintenance page:

```json
{
  "enabled": true,
  "until": "2026-12-01T00:00:00+08:00",
  "message": "当前站点正在维护",
  "detail": "预计最迟开放时间是 12 月 1 日 0:00。"
}
```

- `npm run build` runs `scripts/apply-maintenance.js` after the static export; when enabled it overwrites every generated `dist/**/*.html` with the notice (assets stay untouched).
- `MAINTENANCE_MODE=1` / `MAINTENANCE_MODE=0` overrides `enabled` for one build.
- To restore the normal site: set `enabled` to `false`, commit and push; EdgeOne rebuilds and the maintenance gate no-ops.
- HTML responses are sent with `Cache-Control: no-cache, no-store, must-revalidate` so a redeploy is visible immediately.

---

## API Reference

All runtime APIs are served by the separate `sakurain-api` project at `https://api.sakurain.net`; this repository ships no EdgeOne Functions. Interactive backend docs: [https://api.sakurain.net/docs](https://api.sakurain.net/docs).

The frontend calls these endpoint groups via `API_BASE` (`src/config/version.ts`):

- `GET/POST /api/comments`, `DELETE /api/comments/{id}`: blog comments.
- `GET /api/danmaku/list`, `POST /api/danmaku/add`, `POST /api/danmaku/delete`: EarthOnline danmaku.
- `GET /api/feed/get`, `GET /api/feed/batch-get`, `GET /api/feed/refresh`, `POST /api/feed/batch-refresh`: Friends Circle RSS cache.
- `GET /api/lyric?name=...` or `?url=...`: LRC lyric proxy.
- `GET /api/kitchen/recipes`, `GET /api/friends/list`, `GET /api/friends/status`: kitchen data and friend links.

Authentication, validation, and rate limiting for these endpoints are implemented in `sakurain-api`. Legacy danmaku write requests still include the client-side HMAC headers (`X-Timestamp`, `X-Nonce`, `X-Signature`) when `API_SECRET_KEY` is configured; see the `sakurain-api` README for the backend contract.

---

## Performance

### Optimization Strategies

- **SSG-First Rendering**: ~57 pages are prerendered at build time, eliminating runtime server load for content pages.
- **Turbopack Build & Development**: Fast cold-start and on-demand compilation in development, plus a significantly faster production build.
- **Optimize Package Imports**: `next.config.ts` configures `optimizePackageImports` for `lucide-react` and `framer-motion` to reduce bundle size.
- **Self-Hosted Fonts**: JetBrains Mono, VT323, and Press Start 2P fonts are self-hosted to eliminate external network blocking.
- **Image Optimization**: Next.js Image component is used where possible; large audio files are served as static assets.
- **Mounted Gate Pattern**: Heavy client-side effects are deferred until after hydration to prevent layout shift and hydration mismatch.

### Performance Metrics

| Metric | Target |
|--------|--------|
| First Contentful Paint (FCP) | < 1.5s |
| Largest Contentful Paint (LCP) | < 2.5s |
| Time to Interactive (TTI) | < 3.5s |
| Build Time | < 90s |
| Static Pages | ~57 |
| Edge Route Handlers | 8 |

### Bundle Considerations

- Cesium runtime assets live under `public/cesium/` and are served as static files, not bundled into JavaScript. The directory is gitignored and generated automatically during the build; if it is missing locally, copy it from `node_modules/cesium/Build/Cesium`.
- Cesium is loaded only on the Earth page via a dynamic import with `ssr: false`.
- Heavy interactive pages such as `/earth-online` and `/algo-viz` are marked dynamic to avoid blocking static generation.

---

## Content Management

### Content Pipeline

The project uses a custom content pipeline built on `gray-matter` and `react-markdown`:

- **Source Files**: Blog and notes markdown files live under `content/blog/` and `content/notes/posts/`.
- **Frontmatter**: Each file includes title, date, description, tags, and optional featured flag.
- **Rendering**: `react-markdown` with `remark-gfm`, `remark-math`, and `rehype-katex` handles GitHub-flavored markdown and KaTeX math.
- **Static Generation**: `generateStaticParams` in `app/blog/[slug]/page.tsx` and `app/docs/[[...slug]]/page.tsx` prerenders all content paths.

### Adding a Blog Post

1. Create a new markdown file under `content/blog/`.
2. Add frontmatter at the top:

```markdown
---
title: "Post Title"
date: "2026-07-23"
description: "Short description"
tags: ["Next.js", "EdgeOne"]
featured: true
---
```

3. Write content in Markdown.
4. Run `npm run build` to include the new post in SSG and feeds.

### Adding a Note

1. Create a new markdown file under `content/notes/posts/` using the timestamp filename format `YYYYMMDDHHMMSS.md`.
2. Add frontmatter:

```markdown
---
title: "Note Title"
date: "2026-07-23 14:30"
mood: "happy"
---
```

---

## Security

- Runtime APIs (comments, feeds, lyrics, kitchen data, danmaku, and ops) are hosted in `sakurain-api`; this repository contains only static assets and client code.
- Legacy danmaku write requests use HMAC-SHA256 headers when signing is enabled. `API_SECRET_KEY` is necessarily exposed to the browser, so treat it as a public request-signing key rather than a server secret.
- Comments, friend applications, and other public inputs are validated and rate-limited in `sakurain-api`.
- Never commit `.env`, `.env.local`, service-account JSON, or credentials.

---

## Troubleshooting

### Build Failure: `Cannot find module '../chunks/ssr/[turbopack]_runtime.js'`

**Cause**: Stale Turbopack build cache or mixed old build outputs.

**Solution**:

```bash
rm -rf .next
npm run build
```

### Dev Server Cross-Origin Warning

**Cause**: Next.js 15 warns when accessing `localhost` via `127.0.0.1`.

**Solution**: Already configured in `next.config.ts`:

```ts
allowedDevOrigins: ["localhost", "127.0.0.1"]
```

### Write API Returns `Invalid signature`

**Cause**: `API_SECRET_KEY` does not match the signing configuration in `sakurain-api`, or the system clock is skewed.

**Solution**:

- Use the same value as the backend deployment's `API_DANMAKU_SECRET` when signing is enabled.
- Verify system clock is accurate.
- Check that legacy danmaku requests carry `X-Timestamp`, `X-Nonce`, and `X-Signature` headers.



## Contributing

Contributions are welcome. Please follow this workflow:

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature`.
3. Make changes following the code style guidelines.
4. Run the build: `npm run build`.
5. Commit: `git commit -m 'feat: add new feature'`.
6. Push: `git push origin feature/your-feature`.
7. Open a Pull Request.

### Code Quality Requirements

Before submitting a PR:

- [ ] `npm run build` passes without errors.
- [ ] `npm run lint` passes or only introduces acceptable warnings.
- [ ] New environment variables are documented in `.env.example` and README.
- [ ] Edge Route Handlers include input validation and try-catch around KV operations.
- [ ] No secrets or `.env` files are committed.

---

## Changelog

See [PROGRESS.md](PROGRESS.md) for the detailed migration timeline and key decisions.

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

## Acknowledgments

This project is built with the help of many open-source projects:

- [Next.js](https://nextjs.org/) - React framework
- [React](https://react.dev/) - UI library
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [Cesium](https://cesium.com/) - 3D globe and mapping
- [EdgeOne Pages](https://pages.edgeone.ai/) - Edge deployment platform

---

## Contact

- **Author**: Hosakii.Wayn
- **Website**: [https://sakurain.net](https://sakurain.net)
- **Email**: [Yae_SakuRain@outlook.com](mailto:Yae_SakuRain@outlook.com)
- **GitHub**: [https://github.com/IYeaSakura](https://github.com/IYeaSakura)
- **X**: [https://x.com/Yae_SakuRain](https://x.com/Yae_SakuRain)

---

<p align="center">
  Made by Hosakii.Wayn
</p>
