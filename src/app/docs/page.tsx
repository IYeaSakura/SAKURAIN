import type { Metadata } from "next";
import { Suspense } from "react";
import DocsRuntime from "@/components/docs/DocsRuntime";
import type { DocsConfig } from "@/components/docs/types";
import type { SiteData } from "@/types";
import { readPublicJson } from "@/lib/build-data";
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Documentation',
  description: 'Technical documentation and learning notes.',
  path: '/docs',
});

/**
 * Documentation —— 服务端外壳。
 *
 * 构建期把文档目录读进来，静态导出的 HTML 就有目录树；
 * 正文与最新目录仍由浏览器端从 sakurain-api 读取。
 */
export default async function Page() {
  const [tree, siteData] = await Promise.all([
    readPublicJson<DocsConfig>("docs.json"),
    readPublicJson<SiteData>("site-data.json"),
  ]);

  return (
    <Suspense fallback={null}>
      <DocsRuntime initialTree={tree ?? undefined} initialSiteData={siteData ?? undefined} />
    </Suspense>
  );
}
