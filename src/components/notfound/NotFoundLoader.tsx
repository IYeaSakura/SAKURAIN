'use client';

import dynamic from 'next/dynamic';
import { PageLoader } from '@/components/ui/page-loader';

/** 404 页：预渲染，动画留在客户端。 */
const NotFoundPage = dynamic(() => import('./NotFoundPage'), {
  loading: () => <PageLoader />,
});

export default function NotFoundLoader() {
  return <NotFoundPage />;
}
