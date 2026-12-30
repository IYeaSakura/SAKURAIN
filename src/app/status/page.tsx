import type { Metadata } from 'next';

import SystemPage from '@/components/status/SystemPage';
import { buildMetadata } from '@/lib/seo';

/**
 * System —— 站点运行面板。
 *
 * 只做客户端取数：所有指标都是实时的，静态导出阶段没有意义。
 */
export const metadata: Metadata = buildMetadata({
  title: 'System',
  description: 'Site runtime health, traffic and infrastructure.',
  path: '/status',
});

export default function Page() {
  return <SystemPage />;
}
