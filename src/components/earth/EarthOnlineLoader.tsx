'use client';

import dynamic from 'next/dynamic';
import { PageLoader } from '@/components/ui/page-loader';

/**
 * Phase 1：地球Online 为重度客户端页面（Cesium/Three.js/浏览器 API 深度耦合），
 * 按迁移原则用 ssr:false 动态加载，避免 SSR 阶段的 window/document 访问。
 */
const EarthOnlinePage = dynamic(() => import('./EarthOnlinePage'), {
  ssr: false,
  loading: () => <PageLoader />,
});

export default function EarthOnlineLoader() {
  return <EarthOnlinePage />;
}
