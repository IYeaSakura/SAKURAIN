import type { Metadata } from 'next';
import { KitchenScreen } from '@/components/kitchen/KitchenScreen';
import type { RecipeList } from '@/lib/api/kitchen';
import type { SiteData } from '@/types';
import { fetchApiJson, readPublicJson } from '@/lib/build-data';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Kitchen',
  description: '菜谱合集：家常快手菜的做法、配料与关键步骤记录。',
  path: '/kitchen',
  locale: 'zh_CN',
});

/**
 * 菜谱列表 —— 服务端外壳。
 *
 * 构建期拉一次菜谱列表（失败就算了），静态导出的 HTML 就有菜谱与标签；
 * 浏览器端仍会从 sakurain-api 实时读取。
 */
export default async function Page() {
  const [recipes, siteData] = await Promise.all([
    fetchApiJson<RecipeList>('/api/kitchen/recipes'),
    readPublicJson<SiteData>('site-data.json'),
  ]);

  return (
    <KitchenScreen
      initialData={recipes ?? undefined}
      initialFooter={siteData?.footer}
    />
  );
}
