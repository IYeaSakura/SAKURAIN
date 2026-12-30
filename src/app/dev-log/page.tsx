import type { Metadata } from "next";
import NotesPage from "@/components/notes/NotesPage";
import type { SiteData } from "@/types";
import { readPublicJson } from "@/lib/build-data";
import type { Note } from "@/lib/content/notes";
import { buildMetadata } from '@/lib/seo';

/**
 * Dev Log —— 服务端外壳。
 *
 * 构建期把日志与页脚读进来，静态导出的 HTML 就有真实列表；
 * 浏览器端仍会从 sakurain-api 拉一次最新数据。
 */
export const metadata: Metadata = buildMetadata({
  title: 'Dev Log',
  description: 'Development iterations and technical logs.',
  path: '/dev-log',
});

export default async function Page() {
  const [notesPayload, siteData] = await Promise.all([
    readPublicJson<{ notes: Note[] }>("notes.json"),
    readPublicJson<SiteData>("site-data.json"),
  ]);

  return (
    <NotesPage
      initialNotes={notesPayload?.notes}
      initialFooter={siteData?.footer}
    />
  );
}
