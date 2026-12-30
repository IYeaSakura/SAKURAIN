import type { Metadata } from 'next';

import { LegacyRedirect } from '@/components/legacy/LegacyRedirect';

/**
 * Legacy /notes → /dev-log。
 *
 * 最早的开发日志路由，后来改名 /dev-log。曾短暂指向 /system，
 * 但那里只有运行指标，会让老链接丢掉日志内容。
 */
export const metadata: Metadata = {
  title: 'Dev Log — SAKURAIN',
  robots: { index: false, follow: true },
  alternates: { canonical: '/dev-log' },
};

export default function Page() {
  return <LegacyRedirect to="/dev-log" />;
}
