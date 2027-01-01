#!/usr/bin/env node
/**
 * 构建产物分析：每次构建后跑一下，看清首屏到底背了多少东西。
 *
 * 用法：
 *   node scripts/analyze-bundle.js           # 人读的表格
 *   node scripts/analyze-bundle.js --json    # 机器读，CI 里用来卡阈值
 *
 * 输出三块：首屏同步资源、最大的异步 chunk、与上次基线的差值。
 * 基线存在 .bundle-baseline.json，进 git，这样体积回退能在 review 里看见。
 */

import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, relative } from 'node:path';

const DIST = process.argv.includes('--dist')
  ? process.argv[process.argv.indexOf('--dist') + 1]
  : 'dist';
const BASELINE = '.bundle-baseline.json';
const AS_JSON = process.argv.includes('--json');
const CHECK = process.argv.includes('--check');
/** 单个异步 chunk 超过这个体积就在报告里标红 */
const ASYNC_WARN_KB = 250;
/** 首屏 gzip 总量超过这个数就标红 */
const ENTRY_WARN_KB = 300;
/** 首屏硬预算：超了 CI 直接失败 */
const ENTRY_MAX_KB = 300;
/** Cesium 是 /globe 的按需 chunk，单独放行；其余异步 chunk 硬预算 300KB */
const ASYNC_MAX_KB = 300;
const CESIUM_MAX_KB = 1100;

/** 关键字 → 归属，用来把匿名 chunk 认回具体库 */
const SIGNATURES = [
  ['cesium', 'Cesium（地球）'],
  ['three', 'three.js'],
  ['framer-motion', 'framer-motion'],
  ['react-dom', 'React DOM'],
  ['scheduler', 'scheduler'],
  ['lucide', 'lucide 图标'],
  ['echarts', 'echarts'],
  ['xlsx', 'xlsx'],
  ['katex', 'KaTeX'],
  ['mermaid', 'mermaid'],
];

function gzipSize(path) {
  return gzipSync(readFileSync(path), { level: 9 }).length;
}

function readText(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
}

/** 从 HTML 里抓同步加载的资源（script src + link stylesheet） */
function entryAssets() {
  const html = readText(join(DIST, 'index.html'));
  const js = [...html.matchAll(/src="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1]);
  const css = [...html.matchAll(/href="(\/_next\/static\/[^"]+\.css)"/g)].map((m) => m[1]);
  return [[...new Set(js)], [...new Set(css)]];
}

function measure(relPath) {
  const path = join(DIST, relPath.replace(/^\//, ''));
  try {
    const raw = statSync(path).size;
    return { path: relPath, raw, gzip: gzipSize(path) };
  } catch {
    return null;
  }
}

/** 扫一遍所有 chunk，找最大的那些，并猜归属 */
function asyncChunks() {
  const root = join(DIST, '_next/static/chunks');
  if (!existsSync(root)) return [];
  const out = [];
  for (const name of readdirSync(root)) {
    if (!name.endsWith('.js')) continue;
    const path = join(root, name);
    const size = statSync(path).size;
    if (size < 40 * 1024) continue;
    const head = readText(path).slice(0, 200_000);
    const hit = SIGNATURES.find(([key]) => head.includes(key));
    out.push({
      path: `/_next/static/chunks/${name}`,
      raw: size,
      gzip: gzipSize(path),
      guess: hit ? hit[1] : '业务代码',
    });
  }
  return out.sort((a, b) => b.gzip - a.gzip);
}

function loadBaseline() {
  try {
    return JSON.parse(readText(BASELINE) || '{}');
  } catch {
    return {};
  }
}

const [js, css] = entryAssets();
const entryJs = js.map(measure).filter(Boolean);
const entryCss = css.map(measure).filter(Boolean);
const entryGzip = entryJs.reduce((sum, item) => sum + item.gzip, 0);
const entryCssGzip = entryCss.reduce((sum, item) => sum + item.gzip, 0);
const bigChunks = asyncChunks();

const current = {
  date: new Date().toISOString().slice(0, 10),
  entryJsGzip: entryGzip,
  entryCssGzip,
  entryCount: entryJs.length,
  topChunks: bigChunks.slice(0, 5).map((c) => ({ path: c.path, gzip: c.gzip, guess: c.guess })),
};
const baseline = loadBaseline();
const prev = baseline && baseline.date ? baseline : null;

const kb = (n) => `${Math.round(n / 1024)}KB`;
const violations = [];
if (entryGzip > ENTRY_MAX_KB * 1024) {
  violations.push(`entry JS ${kb(entryGzip)} 超过 ${ENTRY_MAX_KB}KB`);
}
for (const chunk of bigChunks) {
  const limit = chunk.guess.startsWith('Cesium') ? CESIUM_MAX_KB : ASYNC_MAX_KB;
  if (chunk.gzip > limit * 1024) {
    violations.push(`${chunk.path} ${kb(chunk.gzip)} 超过 ${limit}KB（${chunk.guess}）`);
  }
}
if (prev?.entryJsGzip) {
  const growth = entryGzip - prev.entryJsGzip;
  if (growth > Math.max(16 * 1024, prev.entryJsGzip * 0.05)) {
    violations.push(`entry JS 比基线增长 ${kb(growth)}，超过 5% / 16KB`);
  }
}

const delta = (now, before) => {
  if (!before) return '';
  const diff = now - before;
  if (Math.abs(diff) < 512) return ' (=)';
  return diff > 0 ? ` (+${kb(diff)})` : ` (-${kb(-diff)})`;
};

if (AS_JSON) {
  console.log(
    JSON.stringify(
      {
        check: CHECK ? { ok: violations.length === 0, violations } : undefined,
        entry: { js: entryJs, css: entryCss, gzipTotal: entryGzip + entryCssGzip },
        asyncChunks: bigChunks,
        baseline: prev,
      },
      null,
      2
    )
  );
} else {
  console.log(`\n首屏同步资源（dist/index.html 直接引用）`);
  console.log(`  JS  ${entryJs.length} 个  gzip ${kb(entryGzip)}${delta(entryGzip, prev?.entryJsGzip)}`);
  console.log(`  CSS ${entryCss.length} 个  gzip ${kb(entryCssGzip)}${delta(entryCssGzip, prev?.entryCssGzip)}`);
  if (entryGzip > ENTRY_WARN_KB * 1024) {
    console.log(`  ⚠ 超过 ${ENTRY_WARN_KB}KB 阈值`);
  }

  console.log(`\n最大的异步 chunk（不阻塞首屏，但影响对应页面）`);
  for (const chunk of bigChunks.slice(0, 8)) {
    const warn = chunk.gzip > ASYNC_WARN_KB * 1024 ? '  ⚠' : '';
    console.log(`  ${kb(chunk.gzip).padStart(7)}  ${chunk.guess.padEnd(16)} ${chunk.path.split('/').pop()}${warn}`);
  }

  if (prev) {
    const prevTop = new Map((prev.topChunks || []).map((c) => [c.path, c.gzip]));
    const changes = bigChunks
      .map((c) => ({ ...c, prev: prevTop.get(c.path) }))
      .filter((c) => c.prev && Math.abs(c.gzip - c.prev) > 16 * 1024);
    if (changes.length) {
      console.log(`\n相比上次基线变化超过 16KB 的 chunk`);
      for (const c of changes) {
        console.log(`  ${kb(c.gzip).padStart(7)} ${delta(c.gzip, c.prev).padStart(12)}  ${c.guess}`);
      }
    }
  }
  if (CHECK) {
    if (violations.length) {
      console.log('体积预算未通过：');
      for (const message of violations) console.log(`  ✗ ${message}`);
    } else {
      console.log(`体积预算通过（entry ≤ ${ENTRY_MAX_KB}KB，异步 ≤ ${ASYNC_MAX_KB}KB，Cesium ≤ ${CESIUM_MAX_KB}KB）`);
    }
  }
  console.log('');
}

if (!CHECK) {
  writeFileSync(BASELINE, JSON.stringify(current, null, 2) + '\n', 'utf-8');
}

if (CHECK && violations.length) {
  process.exitCode = 1;
}
