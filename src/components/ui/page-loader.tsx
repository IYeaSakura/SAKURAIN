'use client';

import { memo } from 'react';
import { useTranslation } from '@/hooks';

/**
 * 全站统一的加载界面。
 *
 * 之前页面加载有三套长相：RouteLoader / LoadingPlaceholder 两套全屏骨架、
 * 各页面自己写的 `<div className="animate-spin">` 加 `> loading...`。
 * 这里收成一套，样式跟站点的粗边框 + 硬阴影一致，配色全部走 CSS 变量，
 * 深浅色和任意配色下都对。
 *
 * 约定：不要在渲染里读 devicePixelRatio / matchMedia 这类只在浏览器才有的值，
 * 首帧必须和服务端一致，否则会触发 React #418 整棵树重渲染。
 */

export type PageLoaderVariant = 'page' | 'article' | 'grid';

interface PageLoaderProps {
  variant?: PageLoaderVariant;
  /** 覆盖默认的说明文字，例如「正在加载友链…」 */
  label?: string;
}

function SkeletonRows({ rows = 3 }: { rows?: number }) {
  const widths = ['100%', '92%', '68%', '84%', '56%'];
  return (
    <div className="mt-5 space-y-2" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="loader-line h-2"
          style={{
            width: widths[i % widths.length],
            background: 'var(--bg-tertiary)',
            animationDelay: `${i * 120}ms`,
          }}
        />
      ))}
    </div>
  );
}

function ArticleSkeleton() {
  return (
    <div className="mt-6 space-y-3" aria-hidden>
      <div className="loader-line h-5 w-3/4" style={{ background: 'var(--bg-tertiary)' }} />
      <div className="loader-line h-2 w-1/3" style={{ background: 'var(--bg-tertiary)' }} />
      <div className="mt-5 space-y-2">
        {['100%', '96%', '88%', '94%', '60%'].map((w, i) => (
          <div
            key={i}
            className="loader-line h-2"
            style={{ width: w, background: 'var(--bg-tertiary)', animationDelay: `${i * 100}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="mt-6 grid grid-cols-2 gap-3" aria-hidden>
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="loader-line h-16 border-2"
          style={{
            borderColor: 'var(--border-subtle)',
            background: 'var(--bg-tertiary)',
            animationDelay: `${i * 120}ms`,
          }}
        />
      ))}
    </div>
  );
}

export const PageLoader = memo(function PageLoader({ variant = 'page', label }: PageLoaderProps) {
  const { t } = useTranslation();
  const hint = label ?? t.common.loadingPage;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="min-h-screen flex flex-col items-center justify-center px-5 py-16"
      style={{ background: 'var(--bg-primary)' }}
    >
      <div
        className="w-full max-w-sm border-2 p-5 sm:p-6"
        style={{
          background: 'var(--bg-secondary)',
          borderColor: 'var(--border-subtle)',
          boxShadow: '6px 6px 0 var(--border-subtle)',
        }}
      >
        {/* 标识区：logo + 站名 + 状态 */}
        <div className="flex items-center gap-3">
          <div
            className="loader-mark relative h-11 w-11 overflow-hidden border-2"
            style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-primary)' }}
          >
            <img
              src="/image/logo.webp"
              alt=""
              className="h-full w-full object-contain p-1"
              decoding="async"
            />
            <span
              className="loader-shine pointer-events-none absolute inset-y-0 w-1/2"
              style={{
                background:
                  'linear-gradient(100deg, transparent 0%, var(--accent-primary) 50%, transparent 100%)',
                transform: 'skewX(-18deg)',
              }}
            />
          </div>
          <div className="min-w-0">
            <div
              className="font-pixel text-[13px] tracking-[0.28em]"
              style={{ color: 'var(--text-primary)' }}
            >
              SAKURAIN
            </div>
            <div
              className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.18em]"
              style={{ color: 'var(--text-muted)' }}
            >
              loading
            </div>
          </div>
          <span
            className="ml-auto font-mono text-[11px] tabular-nums"
            style={{ color: 'var(--accent-primary)' }}
            aria-hidden
          >
            ···
          </span>
        </div>

        {/* 进度条：扫描式，不依赖 JS 计时，避免骨架跳动 */}
        <div
          className="relative mt-5 h-[3px] overflow-hidden"
          style={{ background: 'var(--bg-tertiary)' }}
          aria-hidden
        >
          <span
            className="loader-sweep absolute inset-y-0 w-2/5"
            style={{ background: 'linear-gradient(90deg, transparent, var(--accent-primary), transparent)' }}
          />
        </div>

        {variant === 'article' && <ArticleSkeleton />}
        {variant === 'grid' && <GridSkeleton />}
        {variant === 'page' && <SkeletonRows />}

        <p
          className="mt-5 font-mono text-[11px]"
          style={{ color: 'var(--text-muted)' }}
        >
          {hint}
        </p>
      </div>
    </div>
  );
});

/**
 * 区块级加载占位：给页面里某一块（3D 地球、图表、评论）用，
 * 不铺满整屏，避免局部加载时整页被一张大骨架盖住。
 */
export const InlineLoader = memo(function InlineLoader({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[180px] flex-col items-center justify-center gap-3 border-2"
      style={{
        background: 'var(--bg-secondary)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="flex items-center gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="loader-dot h-2 w-2"
            style={{ background: 'var(--accent-primary)', animationDelay: `${i * 160}ms` }}
          />
        ))}
      </div>
      <span className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>
        {label ?? t.common.loading}
      </span>
    </div>
  );
});
