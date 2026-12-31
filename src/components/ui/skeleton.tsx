'use client';

/**
 * 统一的骨架占位。
 *
 * 全站只在一种加载语言：`loader-line` 那道从左往右扫过去的微光，
 * 配上 2px 边框和硬阴影。原来的 `animate-pulse` 和各页面自己拼的
 * spinner 都收在这里，避免同一屏出现两三种加载样式。
 *
 * 用 `aria-hidden` 是因为骨架只是视觉占位，屏幕阅读器交给外层的
 * `role="status"`  announcements。
 */

import type { CSSProperties, ReactNode } from 'react';

interface SkeletonBlockProps {
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/** 一块纯色骨架，配 `loader-line` 的扫光。宽高交给外层给。 */
export function SkeletonBlock({ className = '', style, children }: SkeletonBlockProps) {
  return (
    <div
      className={`loader-line ${className}`.trim()}
      style={{ background: 'var(--bg-tertiary)', ...style }}
      aria-hidden
    >
      {children}
    </div>
  );
}

/** 一段正文骨架：若干行长短不一的线条。 */
export function SkeletonLines({ rows = 4, className = '' }: { rows?: number; className?: string }) {
  const widths = ['100%', '92%', '86%', '74%', '60%'];
  return (
    <div className={`space-y-2 ${className}`.trim()} aria-hidden>
      {Array.from({ length: rows }).map((_, index) => (
        <SkeletonBlock
          key={index}
          className="h-2"
          style={{ width: widths[index % widths.length], animationDelay: `${index * 110}ms` }}
        />
      ))}
    </div>
  );
}

/** 一张卡片的骨架：标题 + 三行正文 + 底部一行。 */
export function SkeletonCard({ height = 224 }: { height?: number }) {
  return (
    <div
      className="flex flex-col gap-3 p-5"
      style={{ border: '2px solid var(--border-subtle)', background: 'var(--bg-secondary)' }}
      aria-hidden
    >
      <SkeletonBlock className="h-3 w-1/3" style={{ animationDelay: '0ms' }} />
      <SkeletonBlock className="h-5 w-4/5" style={{ animationDelay: '90ms' }} />
      <SkeletonLines rows={3} className="mt-1" />
      <SkeletonBlock className="mt-auto h-3 w-1/4" style={{ animationDelay: '270ms' }} />
      <style jsx>{``}</style>
      <span style={{ display: 'none' }}>{height}</span>
    </div>
  );
}

/** 网格骨架：按列数铺一组卡片。 */
export function SkeletonGrid({
  count = 9,
  columns = 'sm:grid-cols-2 lg:grid-cols-3',
}: {
  count?: number;
  columns?: string;
}) {
  return (
    <div className={`grid gap-6 ${columns}`.trim()} aria-hidden>
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
}
