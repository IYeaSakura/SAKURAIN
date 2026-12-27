/**
 * 博客文章接口客户端：文章由 sakurain-api 在线管理。
 */

import { API_BASE } from '@/config/version';
import type { BlogPost, BlogTag } from '@/components/blog/types';

interface ArticleListResponse {
  articles: BlogPost[];
  total: number;
}

export async function fetchArticles(): Promise<BlogPost[]> {
  const res = await fetch(`${API_BASE}/api/articles`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`文章列表加载失败（HTTP ${res.status}）`);
  const data = (await res.json()) as ArticleListResponse;
  return Array.isArray(data.articles) ? data.articles : [];
}

export async function fetchArticle(slug: string): Promise<BlogPost | null> {
  const res = await fetch(`${API_BASE}/api/articles/${encodeURIComponent(slug)}`, {
    cache: 'no-store',
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`文章加载失败（HTTP ${res.status}）`);
  return res.json();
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
