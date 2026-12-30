import type { Metadata } from 'next';

import { LegacyRedirect } from '@/components/legacy/LegacyRedirect';

/**
 * 旧 /dev-log 入口 → /system。
 *
 * DEV LOG 已经并入运行面板，这里用整页跳转兜住收藏夹和外部引用。
 * 只保留 title 并声明 noindex：这两个地址不该被收录，否则 og 会跟着
 * 被 Meta 抓取，反而给旧页面灌权重。
 */
export const metadata: Metadata = {
  title: 'System — SAKURAIN',
  robots: { index: false, follow: true },
  alternates: { canonical: '/system' },
};

export default function Page() {
  return <LegacyRedirect to="/system" />;
}
