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
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title} · Sakurain</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center;
    padding: 24px; background: radial-gradient(circle at 20% 0%, #3b1d33, #120c16 55%, #0a070c);
    color: #f6eef4; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  }
  .card {
    width: min(560px, 100%); padding: 40px 32px; border-radius: 24px;
    background: rgba(30, 20, 28, .78); border: 1px solid rgba(244, 114, 182, .22);
    box-shadow: 0 24px 80px rgba(0, 0, 0, .45), inset 0 1px 0 rgba(255, 255, 255, .04);
    text-align: center; backdrop-filter: blur(12px);
  }
  .logo { width: 64px; height: 64px; border-radius: 18px; object-fit: cover; margin-bottom: 18px; box-shadow: 0 8px 30px rgba(244, 114, 182, .2); }
  .badge { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 999px; font-size: 12px; letter-spacing: .08em; color: #f9a8d4; background: rgba(244, 114, 182, .1); border: 1px solid rgba(244, 114, 182, .2); }
  .dot { width: 6px; height: 6px; border-radius: 50%; background: #f472b6; box-shadow: 0 0 12px #f472b6; }
  h1 { margin: 20px 0 12px; font-size: clamp(24px, 5vw, 32px); letter-spacing: .02em; }
  p { margin: 0; color: #cbbbc8; line-height: 1.8; font-size: 15px; }
  .until { margin: 24px 0 4px; padding: 16px; border-radius: 14px; background: rgba(255, 255, 255, .04); border: 1px solid rgba(255, 255, 255, .06); }
  .until-label { font-size: 12px; color: #a892a2; letter-spacing: .08em; }
  .until-value { margin-top: 8px; font-size: clamp(18px, 4vw, 22px); font-weight: 600; color: #fbcfe8; }
  .countdown { margin-top: 10px; font-size: 13px; color: #a892a2; font-variant-numeric: tabular-nums; }
  .foot { margin-top: 28px; font-size: 12px; color: #7d6b78; }
  @media (max-width: 480px) { .card { padding: 30px 20px; border-radius: 20px; } }
</style>
</head>
<body>
  <main class="card">
    <img class="logo" src="/image/logo.webp" alt="Sakurain" onerror="this.style.display='none'">
    <div class="badge"><span class="dot"></span>MAINTENANCE</div>
    <h1>${title}</h1>
    <p>${detail}</p>
    <div class="until">
      <div class="until-label">预计最迟开放时间</div>
      <div class="until-value">${untilText}</div>
      <div class="countdown" id="countdown" data-until="${untilIso}"></div>
    </div>
    <div class="foot">Sakurain · 感谢你的耐心</div>
  </main>
  <script>
    (function () {
      var el = document.getElementById('countdown');
      if (!el) return;
      var until = new Date(el.getAttribute('data-until')).getTime();
      function tick() {
        var diff = until - Date.now();
        if (Number.isNaN(until)) { el.textContent = ''; return; }
        if (diff <= 0) { el.textContent = '维护即将结束，请稍后刷新'; return; }
        var s = Math.floor(diff / 1000);
        var d = Math.floor(s / 86400); s -= d * 86400;
        var h = Math.floor(s / 3600); s -= h * 3600;
        var m = Math.floor(s / 60); s -= m * 60;
        el.textContent = '距离预计恢复还有 ' + (d > 0 ? d + ' 天 ' : '') + h + ' 小时 ' + m + ' 分 ' + s + ' 秒';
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
