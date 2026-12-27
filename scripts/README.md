# Scripts Documentation

This directory contains custom scripts for the SAKURAIN-TECH Next.js project. The production build runs only the steps needed to produce the static site; slower or network-dependent helpers are manual.

For the main project documentation, see [README.md](../README.md) or [README_zh.md](../README_zh.md).

## Build Process

The npm build workflow is defined in `package.json`:

```bash
npm run build
```

1. `node scripts/sync-content-to-public.js`
   - Copies managed content from `content/` to `public/`, including `content/data/*`, `content/docs/*`, and `content/config/*`.
   - Generates `public/data/docs.json` from `content/docs-index.json`.
   - Validates that every file referenced by `content/docs-index.json` exists and warns about missing entries.
   - Preserves friend-link status fields from `public/data/friends.json`; runtime status still comes from `sakurain-api`.
   - Auto-completes `process.steps[*].id` and `services[*].details.sections[*].total` in `site-data.json`.

2. `node scripts/generate-color-themes.js`
   - Regenerates `src/styles/color-themes.generated.css` from `src/config/color-themes.json`.

3. `node scripts/build-next.js`
   - Wraps `next build --turbopack` with `--max-old-space-size=3072` to cut build time and avoid OOM on large builds.
   - Exports static pages and feeds to `dist/`.
   - Copies `.next/BUILD_ID`, `required-server-files.json`, and `export-detail.json` into `dist/` and adjusts paths for EdgeOne Pages.
   - Strips `dist/music/{mp3,music-covers}` (served from the media mirror) but keeps `dist/music/lyric/` as a same-origin fallback.
   - Removes `.next` in CI to free tmpfs space.

4. `node scripts/apply-maintenance.js`
   - When `maintenance.json` has `enabled: true`, overwrites every generated HTML page with the maintenance notice.

The build performs no outbound network requests. Friend-link status is served by `sakurain-api` at runtime, and sitemap submission is manual.

To skip all build scripts and run only `next build`:

```bash
npm run build:fast
```

## Manual Scripts

### `generate-playlist.js`

**Purpose**: Keep the music playlist JSON in sync with files in `public/music/`.

**Usage**:

```bash
npm run generate-playlist
# equivalent to: node scripts/generate-playlist.js
```

Writes `content/data/playlist.json`; lyrics are fetched at runtime. To build the standalone static media mirror at `dist-music/`, use:

```bash
npm run generate-music-site
# equivalent to: node scripts/generate-playlist.js --static-site
```

`public/music/` is local-only media and is not committed. When it is absent the script exits with a warning.

### `calculate-language-stats.js`

**Purpose**: Refresh the home-page language statistics.

**Usage**:

```bash
npm run generate-language-stats
# equivalent to: node scripts/calculate-language-stats.js
```

Reads git-tracked source files and writes `content/data/language-stats.json`. Run it after significant code changes and commit the result.

### `submit-sitemap.js`

**Purpose**: Submit the generated sitemap to search engines (Bing primary, Baidu and Google Search Console optional).

**Usage**:

```bash
BING_API_KEY=<key> node scripts/submit-sitemap.js
SEARCH_ENGINE_SUBMIT=bing,baidu,google BING_API_KEY=<key> BAIDU_PUSH_TOKEN=<token> GOOGLE_SERVICE_ACCOUNT_JSON='{...}' node scripts/submit-sitemap.js
```

Requires credentials and a build that produced `dist/sitemap.xml`. It is not part of the production build.

## Build Integration

```json
{
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "node scripts/sync-content-to-public.js && node scripts/generate-color-themes.js && node scripts/build-next.js && node scripts/apply-maintenance.js",
    "build:fast": "next build --turbopack",
    "generate-playlist": "node scripts/generate-playlist.js",
    "generate-language-stats": "node scripts/calculate-language-stats.js",
    "generate-music-site": "node scripts/generate-playlist.js --static-site",
    "submit-sitemap": "node scripts/submit-sitemap.js",
    "start": "next start",
    "lint": "next lint"
  }
}
```

## Notes

- Scripts use ES modules syntax (`import`/`export`). `"type": "module"` is set in `package.json`.
- The `&&` chain in the `build` script stops on the first failing step.
- `apply-maintenance.js` runs after `next build` because it rewrites exported HTML.
- Always edit friend lists under `content/`; never edit the generated copies in `public/`.
