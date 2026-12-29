/**
 * sitemap 的构建期数据源。
 *
 * Feed 已经搬到后端（`GET https://api.sakurain.net/feed.xml` 等），站点不再生成
 * feed，这里只保留 sitemap 需要的两件事：
 *   - 博客清单：构建期从 sakurain-api 拉一次（文章都在思源里）
 *   - 文档路径：从 content/docs-index.json 推导
 *
 * 仅在服务端（sitemap.ts，Node.js runtime，构建期执行）使用。
 */

import fs from "fs";
import path from "path";

import { fetchArticleEntries } from "@/lib/api/articles";

export const SITE_URL = "https://sakurain.net";

const DOCS_INDEX_PATH = path.join(process.cwd(), "content", "docs-index.json");

export interface SitemapPost {
  slug: string;
  title: string;
  date: string;
  description: string;
  tags: string[];
  author: string;
}

interface DocsIndexItem {
  id: string;
  type: "series" | "doc";
  title?: string;
  description?: string;
  date?: string;
}

interface DocsIndexCategory {
  id: string;
  name?: string;
  items?: DocsIndexItem[];
}

/** 解析日期；非法输入回退到 epoch，保证排序稳定 */
function parseTime(date: string): number {
  const t = new Date(date).getTime();
  return Number.isNaN(t) ? 0 : t;
}

/** ISO 日期（YYYY-MM-DD），供 sitemap lastmod 使用 */
export function formatDate(date: string | Date): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().split("T")[0];
  return d.toISOString().split("T")[0];
}

/**
 * 读取全部博客文章，按日期降序。
 *
 * 文章已经全部搬进思源，主站不再保留本地 markdown，所以构建期也只能
 * 从 sakurain-api 拉清单。拉不到就返回空数组，sitemap 少几条，
 * 但构建不能因此失败。
 */
export async function getBlogPosts(limit?: number): Promise<SitemapPost[]> {
  const entries = await fetchArticleEntries();
  const posts: SitemapPost[] = entries.map((entry) => ({
    slug: entry.slug,
    title: entry.title || entry.slug,
    date: entry.date,
    description: entry.description,
    tags: entry.tags,
    author: entry.author || "SAKURAIN",
  }));

  posts.sort((a, b) => parseTime(b.date) - parseTime(a.date));
  return typeof limit === "number" ? posts.slice(0, limit) : posts;
}

/**
 * 从 content/docs-index.json 推导 docs 页面 URL 路径：
 *   /docs/<categoryId>
 *   /docs/<categoryId>/<itemId>
 *   /docs/<categoryId>/<itemId>/<chapterId>
 */
export function getDocPagePaths(): string[] {
  const paths: string[] = [];

  try {
    const raw = fs.readFileSync(DOCS_INDEX_PATH, "utf-8");
    const docs = JSON.parse(raw) as { categories?: DocsIndexCategory[] };

    for (const category of docs.categories || []) {
      paths.push(`/docs/${category.id}`);

      for (const item of category.items || []) {
        paths.push(`/docs/${category.id}/${item.id}`);

        for (const chapter of (item as DocsIndexItem & { chapters?: { id: string }[] })
          .chapters || []) {
          paths.push(`/docs/${category.id}/${item.id}/${chapter.id}`);
        }
      }
    }
  } catch {
    // docs-index.json 缺失或损坏时跳过 docs URL
  }

  return paths;
}
