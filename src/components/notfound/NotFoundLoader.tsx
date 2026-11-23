'use client';

import dynamic from 'next/dynamic';
import { PageLoader } from '@/components/ui/page-loader';

/**
 * 404 页面 Loader —— Phase 1：整页客户端组件（framer-motion 动画），
 * 按迁移原则用 ssr:false 动态加载。
 */
const NotFoundPage = dynamic(() => import('./NotFoundPage'), {
  ssr: false,
  loading: () => <PageLoader />,
});

export default function NotFoundLoader() {
  return <NotFoundPage />;
}
