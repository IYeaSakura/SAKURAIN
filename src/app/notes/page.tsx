import type { Metadata } from 'next';

import { LegacyRedirect } from '@/components/legacy/LegacyRedirect';

/**
 * Legacy /notes → /system。
 *
 * 最早的开发日志路由，后来改成 /dev-log，现在又并入 /system 运行面板。
 * 直接指向最终地址，少一次中转。
 */
export const metadata: Metadata = {
  title: 'System — SAKURAIN',
  robots: { index: false, follow: true },
  alternates: { canonical: '/system' },
};

export default function Page() {
  return <LegacyRedirect to="/system" />;
}
