'use client';

import dynamic from 'next/dynamic';
import { RouteLoader } from '@/components/RouteLoader';

/** 友链页：预渲染页面骨架与标题，站点列表在客户端拉取。 */
const FriendsPage = dynamic(() => import('./FriendsPage'), {
  loading: () => <RouteLoader />,
});

export default function FriendsPageLoader() {
  return <FriendsPage />;
}
