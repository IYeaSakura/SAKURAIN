#!/usr/bin/env node
/**
 * finalize-pwa —— 构建结束后给 Service Worker 注入缓存版本。
 *
 * public/sw.js 里的 '__PWA_BUILD__' 是占位符。每次构建用 Next 的 BUILD_ID
 * 替换掉，这样新部署会自动让旧缓存失效，不用手动改版本号。
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DIST = path.join(PROJECT_ROOT, 'dist');
const SW_PATH = path.join(DIST, 'sw.js');
const PLACEHOLDER = '__PWA_BUILD__';

function readBuildId() {
  const candidates = [
    path.join(PROJECT_ROOT, '.next', 'BUILD_ID'),
    path.join(DIST, 'BUILD_ID'),
  ];
  for (const candidate of candidates) {
    if (!fs.existsSync(candidate)) continue;
    const value = fs.readFileSync(candidate, 'utf8').trim();
    if (value) return value;
  }
  return null;
}

function readFallbackVersion() {
  try {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(PROJECT_ROOT, 'package.json'), 'utf8')
    );
    return pkg.version || 'dev';
  } catch {
    return 'dev';
  }
}

if (!fs.existsSync(SW_PATH)) {
  console.error('[pwa] dist/sw.js 不存在，跳过注入');
  process.exit(0);
}

const buildId = readBuildId() || readFallbackVersion();
const version = buildId.replace(/[^a-zA-Z0-9._-]/g, '-');
let source = fs.readFileSync(SW_PATH, 'utf8');

if (!source.includes(PLACEHOLDER)) {
  console.log('[pwa] sw.js 已注入版本，跳过');
  process.exit(0);
}

source = source.replaceAll(PLACEHOLDER, version);
fs.writeFileSync(SW_PATH, source, 'utf8');

const offlinePath = path.join(DIST, 'offline.html');
if (!fs.existsSync(offlinePath)) {
  console.warn('[pwa] dist/offline.html 缺失，断网回退页会 404');
} else {
  console.log(`[pwa] Service Worker 缓存版本注入为 ${version}`);
}
