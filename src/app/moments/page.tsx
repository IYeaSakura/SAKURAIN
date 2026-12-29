import type { Metadata } from 'next';
import { MomentsPage } from '@/components/moments/MomentsPage';
import type { SiteData } from '@/types';
import { readPublicJson } from '@/lib/build-data';
import { normalizeMomentData } from '@/lib/api/moments';

/**
 * /moments —— Server Component shell for the moments gallery page.
 */
export const metadata: Metadata = {
  title: '动态 | SAKURAIN',
  description: '生活里的片段与快照。',
};

/**
 * /moments —— 服务端外壳。
 *
 * 构建期读静态动态数据（顺带补齐缺失的 id），静态导出的 HTML 就有真实动态；
 * 浏览器端仍会从 sakurain-api 拉最新数据。
 */
export default async function Page() {
  const [rawMoments, siteData] = await Promise.all([
    readPublicJson<unknown>('moments.json'),
    readPublicJson<SiteData>('site-data.json'),
  ]);

  return (
    <MomentsPage
      initialData={normalizeMomentData(rawMoments) ?? undefined}
      initialFooter={siteData?.footer}
    />
  );
}
