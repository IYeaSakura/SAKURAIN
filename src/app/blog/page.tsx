import type { Metadata } from "next";
import fs from "fs";
import path from "path";
import BlogPageLoader from "@/components/blog/BlogPageLoader";
import type { SiteData } from "@/types";

export const metadata: Metadata = {
  title: "Blog — SAKURAIN",
  description: "Tech blog: exploring frontend, visualization, and creation. Useful, substantial, and fun.",
};

const BLOG_DESCRIPTION = "Tech blog: exploring frontend, visualization, and creation. Useful, substantial, and fun.";

/** Server-side read of site-wide shared data (footer) to avoid a second client-side fetch */
function getFooterData(): SiteData["footer"] | null {
  try {
    const raw = fs.readFileSync(
      path.join(process.cwd(), "public", "data", "site-data.json"),
      "utf-8"
    );
    return (JSON.parse(raw) as SiteData).footer ?? null;
  } catch {
    return null;
  }
}

/** 博客列表 —— 静态壳，文章数据在浏览器里从 sakurain-api 实时读取。 */
export default function Page() {
  const footer = getFooterData();

  return (
    <BlogPageLoader description={BLOG_DESCRIPTION} footer={footer} />
  );
}
