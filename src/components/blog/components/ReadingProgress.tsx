'use client';

/**
 * ReadingProgress —— 文章页的进度条与位置记忆。
 *
 * - 顶部一条细进度条，跟着滚动走
 * - 卸载前把滚动比例存进 localStorage，下次打开回到原处
 * - 滚到 90% 记为已读
 *
 * 恢复位置靠滚动容器自身（不是 window），因为文章页是整页滚动 + 内部容器混用。
 */

import { useEffect, useRef, useState } from 'react';

import {
  READ_THRESHOLD,
  getReadingPosition,
  markRead,
  saveReadingPosition,
} from '@/lib/reading-progress';

interface ReadingProgressProps {
  slug: string;
}

export default function ReadingProgress({ slug }: ReadingProgressProps) {
  const [ratio, setRatio] = useState(0);
  const restoredRef = useRef(false);

  useEffect(() => {
    if (!slug) return;
    restoredRef.current = false;
    setRatio(0);

    const measure = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - doc.clientHeight;
      if (scrollable <= 0) return 0;
      const top = window.scrollY || doc.scrollTop || 0;
      return Math.min(1, Math.max(0, top / scrollable));
    };

    let frame = 0;
    let saving = false;

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const value = measure();
        setRatio(value);
        if (saving) return;
        saving = true;
        // 每次滚动只写一次盘，且不阻塞滚动
        window.setTimeout(() => {
          saving = false;
          saveReadingPosition(slug, value);
          if (value >= READ_THRESHOLD) markRead(slug);
        }, 200);
      });
    };

    // 内容渲染完成后再恢复：等两帧，图片还没回来也不至于跳太远
    const restoreTimer = window.setTimeout(() => {
      if (restoredRef.current) return;
      const saved = getReadingPosition(slug);
      if (!saved || saved.ratio < 0.03 || saved.ratio > 0.98) return;
      restoredRef.current = true;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - doc.clientHeight;
      window.scrollTo({ top: Math.round(scrollable * saved.ratio), behavior: 'auto' });
      // 恢复后立刻重算一次，再等图片把版面撑开时补一次，避免进度条停在旧值
      onScroll();
      window.setTimeout(onScroll, 700);
    }, 260);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.clearTimeout(restoreTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      saveReadingPosition(slug, measure());
    };
  }, [slug]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[3px]"
      style={{ background: 'transparent' }}
    >
      <div
        className="h-full transition-[width] duration-150 ease-out"
        style={{
          width: `${Math.round(ratio * 1000) / 10}%`,
          background: 'var(--accent-primary)',
        }}
      />
    </div>
  );
}
