'use client';

/**
 * 状态面板用的手绘图表。
 *
 * 不引图表库：面板只需要折线、面积、热力图和条，自己写 SVG 反而更轻，
 * 也不会为了几根线把 bundle 拖胖。所有图都吃 CSS 变量，深浅主题自动跟着走。
 */

import type { ReactNode } from 'react';

interface SeriesPoint {
  t: string;
  v: number;
}

function normalise(points: SeriesPoint[]): { xs: number[]; ys: number[]; min: number; max: number } {
  if (points.length === 0) return { xs: [], ys: [], min: 0, max: 0 };
  const values = points.map((point) => point.v);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const xs = points.map((_, index) => (points.length === 1 ? 0 : (index / (points.length - 1)) * 100));
  // 留 8% 顶部余量，避免曲线贴着边框
  const span = max - min || 1;
  const ys = values.map((value) => 100 - ((value - min) / span) * 92 - 4);
  return { xs, ys, min, max };
}

function toPath(points: SeriesPoint[], close: boolean): string {
  const { xs, ys } = normalise(points);
  if (xs.length === 0) return '';
  const line = xs.map((x, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${ys[index].toFixed(2)}`).join(' ');
  if (!close) return line;
  return `${line} L100,100 L0,100 Z`;
}

interface ChartProps {
  data: SeriesPoint[];
  secondary?: SeriesPoint[];
  height?: number;
  accent?: string;
  secondaryAccent?: string;
  unit?: string;
  title: string;
  caption?: ReactNode;
  emptyLabel?: string;
}

export function AreaChart({
  data,
  secondary,
  height = 168,
  accent = 'var(--accent-primary)',
  secondaryAccent = 'var(--accent-secondary)',
  unit = '',
  title,
  caption,
  emptyLabel = '暂无数据',
}: ChartProps) {
  const gradientId = `st-grad-${title.replace(/\s+/g, '-')}`;
  const primaryPath = toPath(data, false);
  const areaPath = toPath(data, true);
  const secondaryPath = secondary && secondary.length ? toPath(secondary, false) : '';
  const { max, min } = normalise(data);
  const hasData = data.length > 0;

  return (
    <div className="st-panel">
      <div className="st-panel-head">
        <h3>{title}</h3>
        <div className="st-panel-meta">
          {hasData ? (
            <>
              <span>
                峰值 <b>{max.toLocaleString()}</b>
                {unit}
              </span>
              <span>
                谷值 <b>{min.toLocaleString()}</b>
                {unit}
              </span>
            </>
          ) : (
            <span>{emptyLabel}</span>
          )}
          {caption}
        </div>
      </div>
      <div className="st-chart" style={{ height }}>
        {hasData ? (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={title}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
                <stop offset="100%" stopColor={accent} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[25, 50, 75].map((line) => (
              <line
                key={line}
                x1="0"
                x2="100"
                y1={line}
                y2={line}
                className="st-chart-grid"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path d={areaPath} fill={`url(#${gradientId})`} />
            <path
              d={primaryPath}
              fill="none"
              stroke={accent}
              strokeWidth="1.75"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            {secondaryPath && (
              <path
                d={secondaryPath}
                fill="none"
                stroke={secondaryAccent}
                strokeWidth="1.4"
                strokeDasharray="3 3"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
        ) : (
          <div className="st-chart-empty">{emptyLabel}</div>
        )}
      </div>
      {hasData && (
        <div className="st-chart-axis">
          <span>{data[0]?.t}</span>
          <span>{data[Math.floor(data.length / 2)]?.t}</span>
          <span>{data[data.length - 1]?.t}</span>
        </div>
      )}
    </div>
  );
}

export function Sparkline({
  data,
  accent = 'var(--accent-primary)',
  height = 46,
  label,
  value,
  unit = '',
  stats,
}: {
  data: SeriesPoint[];
  accent?: string;
  height?: number;
  label: string;
  value: string;
  unit?: string;
  stats?: { avg: number; max: number };
}) {
  const path = toPath(data, false);
  return (
    <div className="st-spark">
      <div className="st-spark-head">
        <span className="st-spark-label">{label}</span>
        <span className="st-spark-value">
          {value}
          <small>{unit}</small>
        </span>
      </div>
      <div className="st-spark-chart" style={{ height }}>
        {data.length > 1 ? (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={label}>
            <path
              d={path}
              fill="none"
              stroke={accent}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        ) : (
          <div className="st-chart-empty">采样中</div>
        )}
      </div>
      {stats ? (
        <p className="st-spark-stats">
          {stats.avg.toFixed(1)} / {stats.max.toFixed(1)}
          <small>{unit}</small>
        </p>
      ) : null}
    </div>
  );
}

const HEAT_LEVELS = [
  'var(--st-heat-0)',
  'var(--st-heat-1)',
  'var(--st-heat-2)',
  'var(--st-heat-3)',
  'var(--st-heat-4)',
];

function heatLevel(count: number, max: number): number {
  if (count <= 0) return 0;
  if (max <= 1) return 4;
  const ratio = count / max;
  if (ratio <= 0.2) return 1;
  if (ratio <= 0.45) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

/** Git 提交热力图。按日期归一到连续 53 周，缺的日期补空格。 */
export function Heatmap({ days }: { days: { date: string; count: number }[] }) {
  if (days.length === 0) {
    return <div className="st-chart-empty">暂无提交记录</div>;
  }
  const byDate = new Map(days.map((day) => [day.date, day.count]));
  const max = Math.max(...days.map((day) => day.count), 1);
  const start = new Date(`${days[0].date}T00:00:00Z`);
  const end = new Date(`${days[days.length - 1].date}T00:00:00Z`);
  const weekdayOffset = start.getUTCDay();
  start.setUTCDate(start.getUTCDate() - weekdayOffset);

  const cells: { key: string; count: number }[] = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    const key = cursor.toISOString().slice(0, 10);
    cells.push({ key, count: byDate.get(key) ?? 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  const totalWeeks = Math.ceil(cells.length / 7);

  return (
    <div className="st-heatmap" style={{ gridTemplateColumns: `repeat(${totalWeeks}, 1fr)` }}>
      {cells.map((cell) => (
        <span
          key={cell.key}
          className="st-heat-cell"
          title={`${cell.key} · ${cell.count} 次提交`}
          style={{ background: HEAT_LEVELS[heatLevel(cell.count, max)] }}
        />
      ))}
    </div>
  );
}

export function Meter({
  label,
  value,
  max,
  unit = '',
  display,
  danger,
}: {
  label: string;
  value: number;
  max: number;
  unit?: string;
  display?: string;
  danger?: boolean;
}) {
  const percent = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className={`st-meter${danger ? ' is-danger' : ''}`}>
      <div className="st-meter-head">
        <span>{label}</span>
        <b>{display ?? `${Math.round(value)}${unit}`}</b>
      </div>
      <div className="st-meter-track">
        <span style={{ width: `${percent}%` }} />
      </div>
      <div className="st-meter-foot">{percent.toFixed(0)}%</div>
    </div>
  );
}

export function StatusBars({ items }: { items: { label: string; count: number }[] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0) || 1;
  if (items.length === 0) return <div className="st-chart-empty">暂无请求</div>;
  return (
    <div className="st-bars">
      {items.map((item) => {
        const percent = (item.count / total) * 100;
        return (
          <div className="st-bar" key={item.label}>
            <span className="st-bar-label">{item.label}</span>
            <div className="st-bar-track">
              <span
                style={{
                  width: `${Math.max(percent, 1.5)}%`,
                  background:
                    item.label.startsWith('5') || item.label.startsWith('4')
                      ? 'var(--accent-secondary)'
                      : 'var(--accent-primary)',
                }}
              />
            </div>
            <span className="st-bar-value">
              {item.count.toLocaleString()}
              <small>{percent.toFixed(1)}%</small>
            </span>
          </div>
        );
      })}
    </div>
  );
}
