import type { Metadata } from "next";
import BlogPageLoader from "@/components/blog/BlogPageLoader";

export const metadata: Metadata = {
  title: "Blog — SAKURAIN",
  description: "Tech blog: exploring frontend, visualization, and creation. Useful, substantial, and fun.",
};

const BLOG_DESCRIPTION = "Tech blog: exploring frontend, visualization, and creation. Useful, substantial, and fun.";

/** 博客列表 —— 静态壳，文章数据在浏览器里从 sakurain-api 实时读取。 */
export default function Page() {
  return <BlogPageLoader description={BLOG_DESCRIPTION} />;
}
