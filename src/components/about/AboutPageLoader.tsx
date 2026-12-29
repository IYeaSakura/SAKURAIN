'use client';

import dynamic from 'next/dynamic';
import { PageLoader } from '@/components/ui/page-loader';

/**
 * About —— 静态导出时预渲染，HTML 里直接带上自我介绍与经历；
 * 弹窗、滚动锁、主题等浏览器逻辑都在 effect 与事件里，不影响服务端渲染。
 */
const AboutPage = dynamic(() => import('./AboutPage'), {
  loading: () => <PageLoader />,
});

export default function AboutPageLoader() {
  return <AboutPage />;
}
