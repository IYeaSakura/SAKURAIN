import type { Metadata } from 'next';

import { LegacyRedirect } from '@/components/legacy/LegacyRedirect';

/**
 * /dev-log —— 已并入 /system 运行面板。
 *
 * 开发日志不再单独成页，旧链接整页跳到 /system，避免外部收藏和搜索结果
 * 直接落进 404。这里保留 noindex，把权重交给 /system。
 */
export const metadata: Metadata = {
  title: 'Dev Log — SAKURAIN',
  robots: { index: false, follow: true },
  alternates: { canonical: '/system' },
};

export default function Page() {
  return <LegacyRedirect to="/system" />;
}
