/**
 * 构建期数据读取 —— 让静态导出时 HTML 里就带上真实内容。
 *
 * 只允许服务端组件 import。浏览器端仍然会向 sakurain-api 拉最新数据，
 * 这里的产物只是首屏（以及搜索引擎、分享抓取器看到的）初始内容。
 *
 * 读取失败一律返回 null，绝不让构建因为某个数据源不可用而失败。
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'public', 'data');

/** 读 public/data 下的静态数据文件（构建脚本已把内容管线产物同步到这里）。 */
export async function readPublicJson<T>(name: string): Promise<T | null> {
  try {
    const raw = await readFile(path.join(DATA_DIR, name), 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * 构建期拉一次后端接口；超时或异常都返回 null。
 *
 * 注意：这里不能写 `cache: 'no-store'`。Next 15 会把它判成 dynamic，
 * `output: "export"` 下所有调用点直接抛错，构建期永远拿不到数据。
 * 构建期只拉一次，不需要额外缓存语义。
 */
export async function fetchApiJson<T>(apiPath: string, timeoutMs = 5000): Promise<T | null> {
  const base = process.env.NEXT_PUBLIC_API_BASE ?? 'https://api.sakurain.net';
  try {
    const res = await fetch(`${base}${apiPath}`, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
