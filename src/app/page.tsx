import type { Metadata } from 'next';

import HomePageLoader from '@/components/HomePageLoader';
import type { BlogPost } from '@/components/blog/types';
import type { SiteData } from '@/types';
import { fetchApiJson, readPublicJson } from '@/lib/build-data';
import type { Note } from '@/lib/content/notes';

/**
 * 首页 —— 服务端外壳。
 *
 * 构建期把站点信息和日志数量读进来，静态导出得到的 HTML 就有真实首屏文案，
 * 浏览器端仍会向 sakurain-api 刷新到最新数据。
 */
export const metadata: Metadata = {
  title: 'SAKURAIN | 2026',
  description:
    'SAKURAIN 的个人主页：算法博弈论、量化系统、Web 工程，以及一些没用的好玩东西。',
};

export default async function Page() {
  const [notesPayload, siteData, articles] = await Promise.all([
    readPublicJson<{ notes: Note[] }>('notes.json'),
    readPublicJson<SiteData>('site-data.json'),
    fetchApiJson<{ articles: BlogPost[] }>('/api/articles'),
  ]);

  return (
    <HomePageLoader
      initialSiteData={siteData ?? undefined}
      initialPosts={articles?.articles}
      initialNotesCount={notesPayload?.notes.length}
    />
  );
}
