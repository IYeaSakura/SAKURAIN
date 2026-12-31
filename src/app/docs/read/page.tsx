'use client';

import { useEffect } from 'react';

/**
 * 旧读页地址的兼容壳：把 /docs/read?category=&item=&chapter= 转到 /doc。
 */
export default function LegacyDocRead() {
  useEffect(() => {
    window.location.replace(`/docs${window.location.search}`);
  }, []);
  return null;
}
