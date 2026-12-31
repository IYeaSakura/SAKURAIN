/**
 * 朋友圈（friends-circle）聚合数据的客户端。
 *
 * 抓取由 sakurain-api 的定时任务完成，条目存在后端缓存里；
 * 前端只按页取合并结果，不再逐个请求源站。
 */

import { CACHE_TTL, cachedJson } from '@/lib/client-cache';
import { API_BASE } from '@/config/version';

export interface FeedEntry {
  title: string;
  link: string;
  description?: string;
  pubDate?: string;
  source: string;
  sourceUrl: string;
  sourceIcon?: string;
  category?: string;
  publishedAt?: number;
}

export interface FeedSourceMeta {
  url: string;
  name: string;
  category: string;
  items: number;
  fetchedAt: number;
}

export interface FeedEntriesPage {
  items: FeedEntry[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  totalPages: number;
  sources: FeedSourceMeta[];
  sourceCount: number;
  /** 最近一次成功抓取的时间戳（毫秒），0 表示还没有任何源抓过。 */
  updatedAt: number;
}

const FEED_ENTRIES_URL = `${API_BASE}/api/feed/entries`;

function isEntriesPage(value: unknown): value is FeedEntriesPage {
  if (!value || typeof value !== 'object') return false;
  const payload = value as Partial<FeedEntriesPage>;
  return Array.isArray(payload.items) && typeof payload.total === 'number';
}

/**
 * 取第 page 页友链聚合条目。
 *
 * `onUpdate` 用于后台/其他视图拿到最新页时同步状态。
 */
export function fetchFeedEntries(
  page = 1,
  pageSize = 9,
  sources?: string[],
  onUpdate?: (data: FeedEntriesPage) => void
): Promise<FeedEntriesPage> {
  const params = new URLSearchParams({
    page: String(Math.max(1, Math.floor(page))),
    pageSize: String(pageSize),
  });
  if (sources && sources.length) params.set('sources', sources.join(','));

  return cachedJson<FeedEntriesPage>(`${FEED_ENTRIES_URL}?${params.toString()}`, {
    ttl: CACHE_TTL.apiList,
    persist: false,
    validate: isEntriesPage,
    onUpdate,
  });
}
