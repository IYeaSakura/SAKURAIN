/**
 * 思源缓存客户端：读 sakurain-api 的 /api/siyuan/*，失败时返回空结果。
 *
 * 思源是内容源，后端会把笔记本落成 JSON 缓存；前端只读缓存，
 * 不直接连思源，也不在浏览器里做鉴权。
 */

import { API_BASE } from '@/config/version';
import { CACHE_TTL, cachedJson } from '@/lib/client-cache';

export type SiyuanType = 'all' | 'blog' | 'moments' | 'recipe' | 'devlog' | 'doc';

export interface SiyuanEntry {
  id: string;
  title: string;
  hpath: string;
  markdown: string;
  assets: string[];
  updated: string;
  created: string;
}

export interface SiyuanPayload {
  notebook: string;
  type: string;
  entries: SiyuanEntry[];
  count: number;
  updated_at: string;
}

export interface SiyuanNotebookStatus {
  notebook_id: string;
  files: string[];
  updated_at: string;
}

export interface SiyuanOverview {
  notebooks: SiyuanNotebookStatus[];
  last_sync: string;
}

function isEntry(value: unknown): value is SiyuanEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.id === 'string' && typeof entry.title === 'string';
}

function isPayload(value: unknown): value is SiyuanPayload {
  if (!value || typeof value !== 'object') return false;
  const payload = value as Record<string, unknown>;
  return (
    typeof payload.notebook === 'string' &&
    Array.isArray(payload.entries) &&
    payload.entries.every(isEntry)
  );
}

/** 列出已经缓存过的笔记本。 */
export async function fetchSiyuanOverview(
  onUpdate?: (data: SiyuanOverview) => void,
): Promise<SiyuanOverview> {
  const empty: SiyuanOverview = { notebooks: [], last_sync: '' };
  try {
    const data = await cachedJson<SiyuanOverview>(`${API_BASE}/api/siyuan`, {
      ttl: CACHE_TTL.apiList,
      persist: true,
      onUpdate: (fresh) => onUpdate?.(fresh),
    });
    if (!data || !Array.isArray(data.notebooks)) return empty;
    return data;
  } catch (error) {
    console.error('Failed to load SiYuan overview:', error);
    return empty;
  }
}

/** 读某个笔记本的缓存；没有缓存或接口失败时返回 null。 */
export async function fetchSiyuanCache(
  notebookId: string,
  type: SiyuanType = 'all',
  onUpdate?: (data: SiyuanPayload) => void,
): Promise<SiyuanPayload | null> {
  try {
    const data = await cachedJson<SiyuanPayload>(
      `${API_BASE}/api/siyuan/${encodeURIComponent(notebookId)}?type=${type}`,
      {
        ttl: CACHE_TTL.apiDetail,
        persist: true,
        onUpdate: (fresh) => onUpdate?.(fresh),
      },
    );
    return isPayload(data) ? data : null;
  } catch (error) {
    console.error(`Failed to load SiYuan cache ${notebookId}/${type}:`, error);
    return null;
  }
}

/** 从思源 Markdown 里摘出资产路径，方便单独展示或下载。 */
export function collectAssets(entries: SiyuanEntry[]): string[] {
  const seen = new Set<string>();
  for (const entry of entries) {
    for (const asset of entry.assets || []) seen.add(asset);
  }
  return Array.from(seen);
}
