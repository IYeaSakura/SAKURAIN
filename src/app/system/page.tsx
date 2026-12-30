import type { Metadata } from 'next';

import SystemPage from '@/components/status/SystemPage';
import { buildMetadata } from '@/lib/seo';

/**
 * System —— 站点运行面板。
 *
 * 只做客户端取数：快照由后端定时刷新，页面加载一次就不再轮询。
 */
export const metadata: Metadata = buildMetadata({
  title: 'System',
  description: 'Site runtime health, traffic and infrastructure.',
  path: '/system',
});

export default function Page() {
  return <SystemPage />;
}
