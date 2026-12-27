#!/usr/bin/env node
/**
 * 用途：把 src/config/color-themes.json 编译成 CSS 变量规则，输出
 *       src/styles/color-themes.generated.css。
 *
 * 为什么要有这一步：主题的 16 个 CSS 变量以前是运行时用 JS 逐个
 * document.documentElement.style.setProperty() 写到 <html> 上的。每次深浅切换都
 * 要重写一遍，长文（KaTeX / 代码高亮几千个节点）会整篇重新算样式，一次能堵住
 * 主线程一秒以上。改成静态 CSS 规则后，切主题只是换 data-theme / data-color-theme
 * 两个属性，浏览器自己挑匹配的规则，开销降到一次常规重算。
 *
 * 改色板：改 color-themes.json 再跑一次本脚本（构建时会自动跑）。
 * 每个强调色还会推导一个可读的前景色 --accent-*-ink，供强调色底上的文字使用。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const dataPath = path.join(root, 'src/config/color-themes.json');
const outPath = path.join(root, 'src/styles/color-themes.generated.css');

const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

const header = `/* 自动生成，别手改：由 scripts/generate-color-themes.js 从
   src/config/color-themes.json 生成。 */
`;

function relativeLuminance(value) {
  if (!/^#[0-9a-f]{6}$/i.test(value)) return 0;
  const [r, g, b] = value
    .slice(1)
    .match(/.{2}/g)
    .map((channel) => parseInt(channel, 16) / 255)
    .map((channel) =>
      channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4
    );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function readableInk(accent) {
  const luminance = relativeLuminance(accent);
  const onWhite = 1.05 / (luminance + 0.05);
  const onBlack = (luminance + 0.05) / 0.05;
  return onWhite >= onBlack ? '#ffffff' : '#000000';
}

const blocks = [];
for (const theme of data.themes) {
  for (const mode of ['light', 'dark']) {
    const tokens = theme[mode];
    const derived = {
      '--accent-primary-ink': readableInk(tokens['--accent-primary']),
      '--accent-secondary-ink': readableInk(tokens['--accent-secondary']),
      '--accent-tertiary-ink': readableInk(tokens['--accent-tertiary']),
    };
    const decls = Object.entries({ ...tokens, ...derived })
      .map(([key, value]) => `  ${key}: ${value};`)
      .join('\n');
    blocks.push(
      `:root[data-color-theme="${theme.id}"][data-theme="${mode}"] {\n${decls}\n}`
    );
  }
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${header}\n${blocks.join('\n\n')}\n`, 'utf8');
console.log(
  `[color-themes] ${data.themes.length} 套配色 × 2 种模式 -> ${path.relative(root, outPath)}`
);
