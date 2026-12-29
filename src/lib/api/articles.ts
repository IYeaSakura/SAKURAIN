/**
 * 博客文章接口客户端：文章由 sakurain-api 在线管理。
 */

import { API_BASE } from '@/config/version';
import { CACHE_TTL, cachedJson, cachedResource, isValidArray } from '@/lib/client-cache';
import type { BlogPost, BlogTag } from '@/components/blog/types';

interface ArticleListResponse {
  articles: BlogPost[];
  total: number;
}

/**
 * 后端字段或缓存结构不完整时直接判为无效，避免把缺 date / tags 的文章交给渲染层。
 */
function isArticle(value: unknown): value is BlogPost {
  if (!value || typeof value !== 'object') return false;
  const post = value as Partial<BlogPost>;
  return (
    typeof post.slug === 'string' &&
    typeof post.title === 'string' &&
    typeof post.date === 'string' &&
    Array.isArray(post.tags) &&
    typeof post.content === 'string'
  );
}

export async function fetchArticles(
  onUpdate?: (posts: BlogPost[]) => void
): Promise<BlogPost[]> {
  const data = await cachedJson<ArticleListResponse>(`${API_BASE}/api/articles`, {
    ttl: CACHE_TTL.apiList,
    persist: true,
    validate: (value): value is ArticleListResponse =>
      !!value &&
      typeof value === 'object' &&
      isValidArray<BlogPost>((value as ArticleListResponse).articles) &&
      (value as ArticleListResponse).articles.every(isArticle),
    onUpdate: onUpdate
      ? (fresh) => onUpdate(Array.isArray(fresh.articles) ? fresh.articles : [])
      : undefined,
  });
  return Array.isArray(data.articles) ? data.articles : [];
}

export async function fetchArticle(slug: string): Promise<BlogPost | null> {
  const url = `${API_BASE}/api/articles/${encodeURIComponent(slug)}`;
  return cachedResource<BlogPost | null>(
    url,
    async () => {
      const res = await fetch(url, { cache: 'no-cache' });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`文章加载失败（HTTP ${res.status}）`);
      return (await res.json()) as BlogPost;
    },
    {
      ttl: CACHE_TTL.apiDetail,
      persist: true,
      validate: (value): value is BlogPost | null =>
        value === null || (typeof value === 'object' && value !== null),
    }
  );
}

export function buildBlogTags(posts: BlogPost[]): BlogTag[] {
  const counter = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.tags) {
      counter.set(tag, (counter.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counter.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
}

export function getArticlePath(slug: string): string {
  return `/blog/read?slug=${encodeURIComponent(slug)}`;
}

/** 构建期用：给 sitemap 和 feed 提供文章清单，失败就返回空数组。
 *
 * 文章正文已经全部在思源里，主站不再保留任何本地 markdown，所以
 * 构建期也只能从后端拿清单。取不到就少几条 sitemap，构建不该因此失败。
 */
export interface ArticleEntry {
  slug: string;
  title: string;
  date: string;
  description: string;
  tags: string[];
  author: string;
}

const REVALIDATE_SECONDS = 60;

export async function fetchArticleEntries(): Promise<ArticleEntry[]> {
  try {
    const res = await fetch(`${API_BASE}/api/articles`, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as ArticleListResponse;
    return (data.articles || []).map((post) => ({
      slug: post.slug,
      title: post.title,
      date: post.date,
      description: post.description ?? '',
      tags: Array.isArray(post.tags) ? post.tags : [],
      author: post.author || 'SAKURAIN',
    }));
  } catch {
    return [];
  }
}
