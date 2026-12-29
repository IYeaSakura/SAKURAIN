'use client';

import dynamic from 'next/dynamic';
import { RouteLoader } from '@/components/RouteLoader';

/** 朋友圈聚合：预渲染页面骨架与标题，条目在客户端拉取。 */
const FeedPage = dynamic(() => import('./FeedPage'), {
  loading: () => <RouteLoader />,
});

export default function FeedPageLoader() {
  return <FeedPage />;
}
