#!/usr/bin/env node
/**
 * 构建后维护模式：把 dist 下所有 HTML 覆盖成维护提示页。
 *
 * 开关在 maintenance.json（enabled / until / message / detail），
 * EdgeOne 每次构建都会执行；关掉时把 enabled 改成 false 再推一次即可恢复。
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const configPath = path.join(rootDir, 'maintenance.json');

function loadConfig() {
  const defaults = {
    enabled: false,
    until: '2026-12-01T00:00:00+08:00',
    message: '当前站点正在维护',
    detail: '预计最迟开放时间是 12 月 1 日 0:00。',
  };
  if (!fs.existsSync(configPath)) return defaults;
  try {
    return { ...defaults, ...JSON.parse(fs.readFileSync(configPath, 'utf8')) };
  } catch (err) {
    console.error('[maintenance] maintenance.json 解析失败，按关闭处理：', err.message);
    return defaults;
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatUntil(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric', month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')} 年 ${Number(get('month'))} 月 ${Number(get('day'))} 日 ${get('hour')}:${get('minute')}`;
}

function renderPage(config) {
  const title = escapeHtml(config.message || '当前站点正在维护');
  const detail = escapeHtml(config.detail || '');
  const untilText = escapeHtml(formatUntil(config.until));
  const untilIso = escapeHtml(config.until);
  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>${title} · SAKURAIN</title>
<style>
  :root {
    color-scheme: dark;
    --bg-primary: #0a0a0a;
    --bg-card: #111111;
    --text-primary: #f5f5f0;
    --text-secondary: #b0b0b0;
    --text-muted: #666666;
    --border-subtle: #ffffff;
    --accent-primary: #569cd6;
    --accent-secondary: #4ec9b0;
    --accent-tertiary: #00e5ff;
    --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    --font-primary: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; padding: 24px;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    background-color: var(--bg-primary);
    background-image:
      linear-gradient(rgba(255, 255, 255, .035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, .035) 1px, transparent 1px);
    background-size: 48px 48px;
    color: var(--text-primary);
    font-family: var(--font-primary);
    -webkit-font-smoothing: antialiased;
  }
  .topbar {
    width: min(760px, 100%); margin: 0 auto 20px;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    font-family: var(--font-mono); font-size: 11px; letter-spacing: .14em; text-transform: uppercase;
    color: var(--text-muted);
  }
  .brand { display: inline-flex; align-items: center; gap: 10px; color: var(--text-primary); font-weight: 600; }
  .brand img { width: 26px; height: 26px; object-fit: contain; }
  .top-meta { display: inline-flex; align-items: center; gap: 8px; }
  .dot { width: 6px; height: 6px; background: var(--accent-secondary); box-shadow: 0 0 10px var(--accent-secondary); }
  .panel {
    width: min(760px, 100%); position: relative;
    background: var(--bg-card);
    border: 2px solid var(--border-subtle);
    padding: clamp(26px, 5vw, 48px);
    box-shadow: 10px 10px 0 rgba(86, 156, 214, .28);
  }
  .panel::before, .panel::after {
    content: ''; position: absolute; width: 10px; height: 10px; pointer-events: none;
  }
  .panel::before { top: -2px; right: -2px; border-top: 2px solid var(--accent-primary); border-right: 2px solid var(--accent-primary); }
  .panel::after { bottom: -2px; left: -2px; border-bottom: 2px solid var(--accent-primary); border-left: 2px solid var(--accent-primary); }
  .kicker {
    display: inline-flex; align-items: center; gap: 8px;
    font-family: var(--font-mono); font-size: 11px; text-transform: uppercase;
    letter-spacing: .18em; color: var(--text-muted);
  }
  .kicker::before { content: ''; width: 8px; height: 8px; background: var(--accent-primary); }
  .code { font-family: var(--font-mono); font-size: 10px; letter-spacing: .1em; color: var(--text-muted); }
  .panel-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  h1 {
    margin: 22px 0 14px; font-size: clamp(28px, 5.4vw, 44px); line-height: 1.18;
    font-weight: 800; letter-spacing: .01em;
    text-shadow: 3px 3px 0 rgba(255, 255, 255, .09);
  }
  .detail { margin: 0; max-width: 56ch; color: var(--text-secondary); font-size: 15px; line-height: 1.9; }
  .rule {
    height: 1px; border: 0; margin: 28px 0 0;
    background: linear-gradient(90deg, var(--accent-primary) 0 2.5rem, rgba(255, 255, 255, .22) 2.5rem 100%);
    opacity: .8;
  }
  .meta { margin: 0; padding: 0; }
  .meta > div {
    display: grid; grid-template-columns: 92px 1fr; gap: 16px; align-items: baseline;
    padding: 14px 0; border-bottom: 1px solid rgba(255, 255, 255, .12);
  }
  .meta dt { margin: 0; font-family: var(--font-mono); font-size: 10px; letter-spacing: .16em; text-transform: uppercase; color: var(--text-muted); }
  .meta dd { margin: 0; font-size: 15px; color: var(--text-primary); }
  .meta dd.accent { color: var(--accent-secondary); font-family: var(--font-mono); letter-spacing: .06em; }
  .countdown {
    margin-top: 22px; padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px;
    background: #0a0a0a; border: 1px dashed rgba(255, 255, 255, .22);
    font-family: var(--font-mono); font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--text-muted);
  }
  .countdown strong { color: var(--accent-primary); font-size: 14px; letter-spacing: .08em; font-weight: 600; }
  .panel-foot {
    margin-top: 30px; padding-top: 16px; border-top: 1px solid rgba(255, 255, 255, .12);
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    font-family: var(--font-mono); font-size: 10px; letter-spacing: .12em; text-transform: uppercase; color: var(--text-muted);
  }
  @media (max-width: 520px) {
    body { padding: 16px; justify-content: flex-start; padding-top: 32px; }
    .panel { box-shadow: 6px 6px 0 rgba(86, 156, 214, .24); }
    .meta > div { grid-template-columns: 72px 1fr; gap: 10px; }
    .top-meta { display: none; }
  }
</style>
</head>
<body>
  <header class="topbar">
    <div class="brand"><img src="/image/logo.webp" alt="SAKURAIN" onerror="this.style.display='none'"><span>SAKURAIN</span></div>
    <div class="top-meta"><span class="dot"></span><span>SYSTEM STATUS / MAINTENANCE</span></div>
  </header>

  <main class="panel">
    <div class="panel-head">
      <span class="kicker">SYSTEM / MAINTENANCE</span>
      <span class="code">PLANNED · BACKEND</span>
    </div>
    <h1>${title}</h1>
    <p class="detail">${detail}</p>
    <hr class="rule">
    <dl class="meta">
      <div><dt>STATUS</dt><dd class="accent">MAINTENANCE</dd></div>
      <div><dt>ETA</dt><dd>${untilText}（UTC+8）</dd></div>
      <div><dt>SCOPE</dt><dd>Backend / API</dd></div>
    </dl>
    <div class="countdown"><span>T-MINUS</span><strong id="countdown" data-until="${untilIso}">--:--:--</strong></div>
    <div class="panel-foot"><span>SAKURAIN · 2026</span><span>感谢你的耐心</span></div>
  </main>

  <script>
    (function () {
      var el = document.getElementById('countdown');
      if (!el) return;
      var until = new Date(el.getAttribute('data-until')).getTime();
      function pad(n) { return String(n).padStart(2, '0'); }
      function tick() {
        if (Number.isNaN(until)) { el.textContent = '--:--:--'; return; }
        var diff = until - Date.now();
        if (diff <= 0) { el.textContent = '即将恢复'; return; }
        var s = Math.floor(diff / 1000);
        var d = Math.floor(s / 86400); s -= d * 86400;
        var h = Math.floor(s / 3600); s -= h * 3600;
        var m = Math.floor(s / 60); s -= m * 60;
        el.textContent = (d > 0 ? d + 'D ' : '') + pad(h) + ':' + pad(m) + ':' + pad(s);
      }
      tick();
      setInterval(tick, 1000);
    })();
  </script>
</body>
</html>`;
}

function walkHtml(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtml(full, files);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      files.push(full);
    }
  }
  return files;
}

function main() {
  const config = loadConfig();
  if (process.env.MAINTENANCE_MODE === '0') config.enabled = false;
  if (process.env.MAINTENANCE_MODE === '1') config.enabled = true;
  if (!config.enabled) {
    console.log('[maintenance] 未开启，保留正常页面');
    return;
  }
  if (!fs.existsSync(distDir)) {
    console.error('[maintenance] dist 不存在，先跑 next build');
    process.exit(1);
  }
  const html = renderPage(config);
  const files = walkHtml(distDir);
  for (const file of files) fs.writeFileSync(file, html);
  console.log(`[maintenance] 已覆盖 ${files.length} 个 HTML，最迟开放：${formatUntil(config.until)}`);
}

main();
