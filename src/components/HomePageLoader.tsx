'use client';

import dynamic from 'next/dynamic';
import { PageLoader } from '@/components/ui/page-loader';
import type { Note } from '@/lib/content/notes';

/**
 * Phase 1：首页为重度客户端页面（特效/Context/浏览器 API 深度耦合），
 * 按迁移原则用 ssr:false 动态加载，避免 SSR 阶段的 window/document 访问。
 * Recent posts and dev-log data are injected by the server component at build time.
 */
const HomePage = dynamic(() => import('./HomePage'), {
  ssr: false,
  loading: () => <PageLoader />,
});

interface HomePageLoaderProps {
  notes: Note[];
}

export default function HomePageLoader({ notes }: HomePageLoaderProps) {
  return <HomePage notes={notes} />;
}
