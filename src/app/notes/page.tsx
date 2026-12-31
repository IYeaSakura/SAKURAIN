import type { Metadata } from 'next';

import { LegacyRedirect } from '@/components/legacy/LegacyRedirect';

/**
 * Legacy /notes → /system。
 *
 * 最早的开发日志路由，后来改名 /dev-log，再后来随日志一起并入 /system。
 */
export const metadata: Metadata = {
  title: 'Dev Log — SAKURAIN',
  robots: { index: false, follow: true },
  alternates: { canonical: '/system' },
};

export default function Page() {
  return <LegacyRedirect to="/system" />;
}
