/**
 * 文档客户端：目录和正文都从 sakurain-api 读取。
 *
 * 内容源在思源，后端已经做了缓存，构建产物里不再放 docs.json 和 markdown
 * 副本——那份副本既拖慢部署，又会让线上数据和后台编辑对不上。
 */

import { API_BASE } from '@/config/version';
import { CACHE_TTL, cachedJson, cachedResource } from '@/lib/client-cache';
import type {
  Chapter,
  DocCategory,
  DocItem,
  DocsConfig,
} from '@/components/docs/types';

const DOCS_TREE_URL = `${API_BASE}/api/docs`;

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
  return cachedJson<DocsConfig>(DOCS_TREE_URL, {
    ttl: CACHE_TTL.apiList,
    persist: true,
    validate: isDocsConfig,
    onUpdate,
  });
}

/**
 * 读取单篇文档或系列章节正文。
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
  return cachedResource<string>(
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
}
