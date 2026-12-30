'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * 旧 /status 入口。
 *
 * 面板搬到 /system 了，这里用一次客户端跳转兜住已收藏的地址。
 */
export default function StatusRedirect() {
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
