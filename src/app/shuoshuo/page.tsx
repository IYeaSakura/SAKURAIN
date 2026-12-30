import type { Metadata } from 'next';

import { LegacyRedirect } from '@/components/legacy/LegacyRedirect';

/**
 * Legacy /shuoshuo → /system。
 *
 * 和 /notes 一样，原来指向 /dev-log，现在直接落到 /system。
 */
export const metadata: Metadata = {
  title: 'System — SAKURAIN',
  robots: { index: false, follow: true },
  alternates: { canonical: '/system' },
};

export default function Page() {
  return <LegacyRedirect to="/system" />;
}
