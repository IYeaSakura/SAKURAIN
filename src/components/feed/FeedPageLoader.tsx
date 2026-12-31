'use client';

/**
 * 朋友圈页的懒加载壳：首屏只出骨架，聚合数据按页从后端取。
 * 骨架统一走 components/ui/skeleton，和全站加载语言保持一致。
 */

import dynamic from 'next/dynamic';
import { SkeletonBlock, SkeletonGrid } from '@/components/ui/skeleton';

const FriendsCircle = dynamic(() => import('./FriendsCircle'), {
  ssr: false,
  loading: () => (
    <div className="ff-feed relative min-h-screen">
      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-32 sm:px-6 lg:pt-36">
        <SkeletonBlock className="mb-4 h-10 w-56" />
        <SkeletonBlock className="mb-10 h-4 w-80 max-w-full" style={{ animationDelay: '90ms' }} />
        <SkeletonGrid count={9} />
      </main>
    </div>
  ),
});

export default function FeedPageLoader() {
  return <FriendsCircle />;
}
