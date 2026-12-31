#!/usr/bin/env node
/**
 * trim-static-content —— 把已经搬到后端的静态内容副本从构建产物里删掉。
 *
 * 文档、日志、博客、Moments、搜索索引现在都由 sakurain-api 提供（内容源是
 * 思源），构建期再往 dist 里塞一份只会让 EdgeOne 每次多上传几 MB，而且
 * content/docs 里有中文和空格文件名，上传阶段容易卡住。
 *
 * 只删产物，不动 public/ 与 content/：本地开发仍然可以用静态副本。
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DIST = path.join(PROJECT_ROOT, 'dist');

/** 构建产物里应当消失的路径（相对 dist/）。 */
const TARGETS = [
  // 注意：'config'、'docs' 这种路径现在是路由产物（docs.html + docs/read.html），
  // 不是内容副本，删了会让 /docs 与旧读页地址直接 404，所以不在清单里。
  'data/docs.json',
  'data/notes.json',
  'data/moments.json',
  'data/blog.json',
  'data/search-index.json',
  'data/site-data.json',
];

if (!fs.existsSync(DIST)) {
  console.log('[trim-content] dist 不存在，跳过');
  process.exit(0);
}

let removed = 0;
for (const target of TARGETS) {
  const full = path.join(DIST, target);
  if (!fs.existsSync(full)) continue;
  fs.rmSync(full, { recursive: true, force: true });
  removed += 1;
  console.log(`[trim-content] 移除 ${target}`);
}

console.log(`[trim-content] 完成，移除 ${removed} 项静态内容副本`);
