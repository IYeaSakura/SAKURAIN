import type { Metadata } from 'next';
import { Suspense } from 'react';

import SearchPage from '@/components/search/SearchPage';
import { PageLoader } from '@/components/ui/page-loader';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Search',
  description: '搜索博客文章、开发日志、技术文档与菜谱。',
  path: '/search',
});

export default function Page() {
  return (
    <Suspense fallback={<PageLoader />}>
      <SearchPage />
    </Suspense>
  );
}
