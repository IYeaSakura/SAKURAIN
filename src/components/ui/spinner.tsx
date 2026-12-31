'use client';

/**
 * 行内加载指示：三个跟着节拍呼吸的方块。
 *
 * 之前文档搜索、图片预览、图表渲染、表单提交各画各的（lucide 的 Loader2 转圈、
 * border-top 透明圆环、animate-spin……），同一个站点里出现好几种加载语言。
 * 这里收成一种，配色和节奏跟 PageLoader / 骨架共用 `loader-dot` 关键帧。
 *
 * 方形而不是圆形，是为了和站点整套硬边、2px 描边、硬阴影的语言对齐。
 */

import { memo } from 'react';
import { useTranslation } from '@/hooks';

interface SpinnerProps {
  /** 方块边长，默认 6 */
  size?: number;
  /** 可选的说明文字，给了就在点阵右侧排版 */
  label?: string;
  /** 只有点阵没有文字时的垂直对齐 */
  className?: string;
}

function SpinnerBase({ size = 6, label, className = '' }: SpinnerProps) {
  const { t } = useTranslation();
  const dots = (
    <span className="inline-flex items-center gap-1.5" aria-hidden>
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="loader-dot"
          style={{
            width: size,
            height: size,
            background: 'var(--accent-primary)',
            animationDelay: `${index * 160}ms`,
          }}
        />
      ))}
    </span>
  );

  if (!label) {
    return (
      <span
        role="status"
        aria-live="polite"
        aria-label={t.common.loading}
        className={`inline-flex items-center ${className}`.trim()}
      >
        {dots}
      </span>
    );
  }

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 ${className}`.trim()}
    >
      {dots}
      <span
        className="font-mono text-[11px] uppercase tracking-[0.16em]"
        style={{ color: 'var(--text-muted)' }}
      >
        {label}
      </span>
    </span>
  );
}

export const Spinner = memo(SpinnerBase);
