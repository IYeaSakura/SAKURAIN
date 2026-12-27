import type { Metadata } from "next";
import LegacyBlogRedirect from "@/components/blog/LegacyBlogRedirect";
import { getAllPosts, getPostBySlug } from "@/lib/content/blog";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** 全部文章 slug 构建期静态生成 */
export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

/** 仅生成静态参数覆盖的 slug，其余 404 */
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    return { title: "文章不存在 —— SAKURAIN" };
  }

  return {
    title: `${post.title} —— SAKURAIN`,
    description: post.description,
    keywords: post.tags,
    authors: [{ name: post.author }],
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date,
      tags: post.tags,
      images: post.cover ? [post.cover] : undefined,
    },
  };
}

/** 旧的 /blog/<slug> 链接保留，统一跳到运行时文章页。 */
export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  return <LegacyBlogRedirect slug={slug} />;
}
