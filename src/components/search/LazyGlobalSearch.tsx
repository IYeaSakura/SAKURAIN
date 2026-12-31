'use client';

/**
 * 全局搜索面板的懒加载外壳。
 *
 * 面板只有按下 Ctrl/Cmd+K 才会用到，但挂在 layout 上时它的代码会跟着首屏一起下载
 * （连同它依赖的动画库）。这里推迟到第一次真正打开时才 import，
 * 之后留在树里，所以关掉再打开不会有重新加载的延迟。
 */

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

import { useGlobalSearch } from './SearchProvider';

const GlobalSearch = dynamic(
  () => import('./GlobalSearch').then((module) => module.GlobalSearch),
  { ssr: false }
);

export function LazyGlobalSearch() {
  const { isOpen } = useGlobalSearch();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (isOpen) setMounted(true);
  }, [isOpen]);

  if (!mounted) return null;
  return <GlobalSearch />;
}
