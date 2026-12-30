import type { Metadata } from 'next';

import { LegacyRedirect } from '@/components/legacy/LegacyRedirect';

/**
 * Legacy /shuoshuo → /system。
 *
 * 说说对应的页面是 Moments，直接落到那里。
 */
export const metadata: Metadata = {
  title: 'Moments — SAKURAIN',
  robots: { index: false, follow: true },
  alternates: { canonical: '/moments' },
};

export default function Page() {
  return <LegacyRedirect to="/moments" />;
}
