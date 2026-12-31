'use client';

/**
 * 朋友圈页的懒加载壳：首屏只出骨架，聚合数据按页从后端取。
 */

import dynamic from 'next/dynamic';

const FriendsCircle = dynamic(() => import('./FriendsCircle'), {
  ssr: false,
  loading: () => (
    <div className="ff-feed relative min-h-screen">
      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-32 sm:px-6 lg:pt-36">
        <div className="mb-4 h-12 w-64 animate-pulse" style={{ background: 'var(--bg-secondary)' }} />
        <div className="mb-10 h-6 w-96 max-w-full animate-pulse" style={{ background: 'var(--bg-secondary)' }} />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, index) => (
            <div
              key={index}
              className="h-56 animate-pulse"
              style={{ border: '2px solid var(--border-subtle)', background: 'var(--bg-secondary)' }}
            />
          ))}
        </div>
      </main>
    </div>
  ),
});

export default function FeedPageLoader() {
  return <FriendsCircle />;
}
