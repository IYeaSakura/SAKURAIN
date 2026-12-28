import type { Metadata } from "next";
import { Suspense } from "react";
import DocsRuntime from "@/components/docs/DocsRuntime";
import { getAllDocPaths } from "@/lib/content/docs";

/**
 * 为部署环境没有开启重写时保留旧文档路径的静态外壳。
 * 网页内容仍由 DocsRuntime 在浏览器里从后端实时读取，不在这里写死正文。
 * 新增文档的深层路径由 edgeone.json 重写到 /docs/read 进入同一运行时。
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllDocPaths()
    .filter((entry) => entry.slug.length > 0)
    .map((entry) => ({ slug: entry.slug }));
}

export const metadata: Metadata = {
  title: "Documentation — SAKURAIN",
  description: "Technical documentation and learning notes.",
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <DocsRuntime />
    </Suspense>
  );
}
