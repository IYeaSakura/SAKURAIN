/**
 * 全站搜索接口封装。
 *
 * 后端 `/api/search` 是实时索引（思源内容 + 博客 + 文档 + 菜谱），
 * 比构建期生成的 search-index.json 新，也带高亮片段。前端命令面板优先走这里，
 * 接口不可用时回退到本地静态索引。
 */

import { API_BASE } from '@/config/version';
import { CACHE_TTL, cachedJson } from '@/lib/client-cache';
import type { SearchDocumentType, SearchResult } from '@/lib/search';

export interface ApiSearchItem {
  kind: 'note' | 'blog' | 'doc' | 'recipe';
  id: string;
  title: string;
  /** 已做 HTML 转义、用 <mark> 包了命中的片段，可直接渲染。 */
  snippet: string;
  url: string;
  score: number;
  updated: string;
}

export interface ApiSearchResponse {
  query: string;
  total: number;
  took: number;
  items: ApiSearchItem[];
}

const KIND_TO_TYPE: Record<ApiSearchItem['kind'], SearchDocumentType> = {
  note: 'note',
  blog: 'post',
  doc: 'doc',
  recipe: 'recipe',
};

/**
 * 把后端结果映射成前端 SearchResult，这样命令面板不用为两种数据源写两套渲染。
 *
 * snippet 里的 `<mark>` 先换成 `**`，沿用现有 renderExcerpt 的标记约定。
 */
function toSearchResult(item: ApiSearchItem): SearchResult {
  const mark = /<\/?mark>/g;
  return {
    document: {
      id: item.id,
      type: KIND_TO_TYPE[item.kind] ?? 'page',
      title: item.title,
      description: item.snippet.replace(mark, ''),
      content: '',
      href: item.url,
      date: item.updated,
      tags: [],
      category: item.kind,
    },
    score: item.score,
    matches: [],
    excerpt: item.snippet.replace(mark, '**'),
  };
}

/** 内存缓存：命令面板里反复改关键词时不必每次重新过一遍存储层。 */
const MEMORY_TTL = 60_000;
const MEMORY_LIMIT = 60;
const memory = new Map<string, { at: number; items: SearchResult[] }>();

/**
 * 查后端搜索接口。失败时抛出，由调用方决定要不要回退到本地索引。
 */
export async function fetchSearch(query: string, limit = 20): Promise<SearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const cacheKey = `${trimmed}#${limit}`;
  const hit = memory.get(cacheKey);
  if (hit && Date.now() - hit.at < MEMORY_TTL) {
    return hit.items;
  }

  const url = `${API_BASE}/api/search?q=${encodeURIComponent(trimmed)}&limit=${limit}`;
  const payload = await cachedJson<ApiSearchResponse>(url, {
    ttl: CACHE_TTL.apiList,
    persist: true,
  });

  if (!payload || !Array.isArray(payload.items)) return [];
  const results = payload.items.map(toSearchResult);

  if (memory.size >= MEMORY_LIMIT) {
    const oldest = memory.keys().next().value;
    if (oldest) memory.delete(oldest);
  }
  memory.set(cacheKey, { at: Date.now(), items: results });
  return results;
}
