import type { Metadata } from "next";
import BlogPageLoader from "@/components/blog/BlogPageLoader";
import type { BlogPost } from "@/components/blog/types";
import type { SiteData } from "@/types";
import { fetchApiJson, readPublicJson } from "@/lib/build-data";
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Blog',
  description: 'Tech blog: exploring frontend, visualization, and creation. Useful, substantial, and fun.',
  path: '/blog',
});

const BLOG_DESCRIPTION = "Tech blog: exploring frontend, visualization, and creation. Useful, substantial, and fun.";

/**
 * 博客列表 —— 服务端外壳。
 *
 * 构建期拉一次文章元数据，静态导出的 HTML 就有列表与摘要；
 * 浏览器端仍会从 sakurain-api 实时读取。
 */
export default async function Page() {
  const [articles, siteData] = await Promise.all([
    fetchApiJson<{ articles: BlogPost[] }>("/api/articles"),
    readPublicJson<SiteData>("site-data.json"),
  ]);

  return (
    <BlogPageLoader
      description={BLOG_DESCRIPTION}
      initialPosts={articles?.articles}
      initialFooter={siteData?.footer}
    />
  );
}
