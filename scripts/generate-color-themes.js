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

const blocks = [];
for (const theme of data.themes) {
  for (const mode of ['light', 'dark']) {
    const tokens = theme[mode];
    const decls = Object.entries(tokens)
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
