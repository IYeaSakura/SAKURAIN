'use client';

import { useEffect } from 'react';

/**
 * 按界面语言改浏览器标签标题。
 *
 * 静态导出时 metadata 只能写死一种语言，切到另一种语言就会露出别的语言的标题；
 * 页面拿到自己的文案后在这里覆盖一次。
 */
export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    if (!title) return;
    document.title = title;
  }, [title]);
}
