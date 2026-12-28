/**
 * 文档客户端：目录和正文都优先读 sakurain-api，失败时回退到构建期静态文件。
 */

import { API_BASE } from '@/config/version';
import { CACHE_TTL, cachedJson, cachedResource } from '@/lib/client-cache';
import type {
  Chapter,
  DocCategory,
  DocItem,
  DocSeries,
  DocsConfig,
  SingleDoc,
} from '@/components/docs/types';

const DOCS_TREE_URL = `${API_BASE}/api/docs`;
const DOCS_TREE_FALLBACK_URL = '/data/docs.json';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isChapter(value: unknown): value is Chapter {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.description === 'string' &&
    typeof value.path === 'string' &&
    typeof value.order === 'number'
  );
}

function isDocItem(value: unknown): value is DocItem {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || typeof value.title !== 'string') return false;
  if (typeof value.description !== 'string' || typeof value.icon !== 'string') return false;
  if (value.type === 'series') {
    return Array.isArray(value.chapters) && value.chapters.every(isChapter);
  }
  if (value.type === 'doc') {
    return typeof value.path === 'string';
  }
  return false;
}

function isCategory(value: unknown): value is DocCategory {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.icon === 'string' &&
    Array.isArray(value.items) &&
    value.items.every(isDocItem)
  );
}

function isDocsConfig(value: unknown): value is DocsConfig {
  if (!isRecord(value)) return false;
  return (
    typeof value.title === 'string' &&
    typeof value.description === 'string' &&
    Array.isArray(value.categories) &&
    value.categories.every(isCategory)
  );
}

export async function fetchDocsTree(
  onUpdate?: (data: DocsConfig) => void
): Promise<DocsConfig> {
  try {
    return await cachedJson<DocsConfig>(DOCS_TREE_URL, {
      ttl: CACHE_TTL.apiList,
      persist: true,
      validate: isDocsConfig,
      onUpdate,
    });
  } catch (error) {
    console.warn('[docs] backend unavailable, using static tree:', error);
    return cachedJson<DocsConfig>(DOCS_TREE_FALLBACK_URL, {
      ttl: CACHE_TTL.staticData,
      persist: true,
      validate: isDocsConfig,
      onUpdate,
    });
  }
}

function stripFrontmatter(text: string): string {
  const normalized = text.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---')) return normalized.trim();
  const match = normalized.match(/^---\s*\n[\s\S]*?\n---\s*\n?/);
  return (match ? normalized.slice(match[0].length) : normalized).trim();
}

function findStaticDoc(
  tree: DocsConfig,
  categoryId: string,
  itemId: string,
  chapterId?: string
): { path: string } | null {
  const category = tree.categories.find((entry) => entry.id === categoryId);
  const item = category?.items.find((entry) => entry.id === itemId);
  if (!item) return null;
  if (item.type === 'series') {
    if (!chapterId) return null;
    const series = item as DocSeries;
    const chapter = series.chapters.find((entry) => entry.id === chapterId);
    return chapter ? { path: chapter.path } : null;
  }
  if (chapterId) return null;
  return { path: (item as SingleDoc).path };
}

/**
 * 读取单篇文档或系列章节正文。
 * 先请求后端；后端不可用时用静态 docs.json 找到 Markdown 路径再读取。
 */
export async function fetchDocsContent(
  categoryId: string,
  itemId: string,
  chapterId?: string
): Promise<string> {
  const suffix = chapterId
    ? `/${encodeURIComponent(chapterId)}`
    : '';
  const apiUrl = `${API_BASE}/api/docs/${encodeURIComponent(categoryId)}/${encodeURIComponent(itemId)}${suffix}`;
  try {
    return await cachedResource<string>(
      apiUrl,
      async () => {
        const res = await fetch(apiUrl, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`[docs] request failed: ${res.status}`);
        const data = (await res.json()) as { content?: unknown };
        if (typeof data.content !== 'string') {
          throw new Error('[docs] invalid document payload');
        }
        return data.content;
      },
      {
        ttl: CACHE_TTL.apiDetail,
        persist: true,
        validate: (value): value is string => typeof value === 'string',
      }
    );
  } catch (error) {
    console.warn('[docs] backend document unavailable, using static markdown:', error);
    const tree = await cachedJson<DocsConfig>(DOCS_TREE_FALLBACK_URL, {
      ttl: CACHE_TTL.staticData,
      persist: true,
      validate: isDocsConfig,
    });
    const target = findStaticDoc(tree, categoryId, itemId, chapterId);
    if (!target) throw new Error('[docs] document not found in static fallback');
    return cachedResource<string>(
      target.path,
      async () => {
        const res = await fetch(target.path);
        if (!res.ok) throw new Error(`[docs] markdown request failed: ${res.status}`);
        return stripFrontmatter(await res.text());
      },
      {
        ttl: CACHE_TTL.staticData,
        persist: true,
        validate: (value): value is string => typeof value === 'string',
      }
    );
  }
}
