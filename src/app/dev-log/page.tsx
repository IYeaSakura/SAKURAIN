'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * 旧 /dev-log 入口。
 *
 * 页面已经换成 /system。静态导出没法做真 301，这里用一次客户端跳转兜住
 * 收藏夹和外部引用；线上再叠一条 EdgeOne redirect。
 */
export default function DevLogRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/system');
  }, [router]);

  return (
    <main className="st-page">
      <div className="st-loading">
        <span className="st-loading-dot" />
        System
      </div>
    </main>
  );
}
