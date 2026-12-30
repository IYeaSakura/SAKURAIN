import type { Metadata } from 'next';

import { LegacyRedirect } from '@/components/legacy/LegacyRedirect';

/**
 * 旧 /status 入口 → /system。
 *
 * 面板刚改名时用过这个地址，现在统一到 /system。同样整页跳转 + noindex。
 */
export const metadata: Metadata = {
  title: 'System — SAKURAIN',
  robots: { index: false, follow: true },
  alternates: { canonical: '/system' },
};

export default function Page() {
  return <LegacyRedirect to="/system" />;
}
