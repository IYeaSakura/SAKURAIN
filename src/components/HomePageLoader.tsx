'use client';

import dynamic from 'next/dynamic';

import { PageLoader } from '@/components/ui/page-loader';
import type { BlogPost } from '@/components/blog/types';
import type { SiteData } from '@/types';

/**
 * 首页 —— 静态导出时照常预渲染，让 HTML 里带上首屏文案（可被索引、可被分享抓取）。
 * 浏览器专有逻辑都在 useEffect 里，服务端只渲染默认态；数据仍在客户端补齐。
 */
const HomePage = dynamic(() => import('./HomePage'), {
  loading: () => <PageLoader />,
});

interface HomePageLoaderProps {
  /** 构建期读到的站点信息、文章与日志数量，用于首屏与静态导出。 */
  initialSiteData?: SiteData;
  initialPosts?: BlogPost[];
  initialNotesCount?: number;
}

export default function HomePageLoader({
  initialSiteData,
  initialPosts,
  initialNotesCount,
}: HomePageLoaderProps) {
  return (
    <HomePage
      initialSiteData={initialSiteData}
      initialPosts={initialPosts}
      initialNotesCount={initialNotesCount}
    />
  );
}
