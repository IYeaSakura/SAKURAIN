'use client';

import { memo } from 'react';
import { InlineLoader, PageLoader } from './page-loader';

/**
 * 全屏首屏加载占位（ClientEffects 首屏遮罩用）。
 *
 * 视觉统一在 page-loader 里，这里只转一层，保留原来的导入名。
 */
export const LoadingPlaceholder = memo(() => {
  return <PageLoader />;
});
LoadingPlaceholder.displayName = 'LoadingPlaceholder';

/** 区块级占位，给局部 Suspense 用 */
export const SectionLoadingPlaceholder = memo(({ label }: { label?: string }) => {
  return <InlineLoader label={label} />;
});
SectionLoadingPlaceholder.displayName = 'SectionLoadingPlaceholder';
