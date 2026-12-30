'use client';

import { useEffect } from 'react';

/**
 * 旧路径的统一跳转组件。
 *
 * 用 window.location.replace 做整页跳转，而不是 next/navigation 的 router：
 * SPA 跳转会让目标页的 og/twitter meta 和本页叠加成两份，整页替换则完全
 * 重新加载目标文档，不会残留。
 *
 * 页面本身只留一个 loading 状态，配合 page.tsx 里的 robots: noindex 使用——
 * 这些地址不该被索引，只是给收藏夹和外部引用兜底。
 */
export function LegacyRedirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);

  return (
    <main className="st-page">
      <div className="st-loading">
        <span className="st-loading-dot" />
        System
      </div>
    </main>
  );
}
