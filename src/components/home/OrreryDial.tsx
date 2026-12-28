'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import { useSettings, useTranslation } from '@/hooks';

const GOLD = 'var(--obs-gold)';
const ROSE = 'var(--obs-rose)';
const VERM = 'var(--obs-vermilion)';
const IVORY = 'var(--obs-ivory)';

const MONTHS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function starPath(x: number, y: number, r: number): string {
  return [
    `M${x} ${y - r}`,
    `C${x + r * 0.12} ${y - r * 0.25} ${x + r * 0.25} ${y - r * 0.12} ${x + r} ${y}`,
    `C${x + r * 0.25} ${y + r * 0.12} ${x + r * 0.12} ${y + r * 0.25} ${x} ${y + r}`,
    `C${x - r * 0.12} ${y + r * 0.25} ${x - r * 0.25} ${y + r * 0.12} ${x - r} ${y}`,
    `C${x - r * 0.25} ${y - r * 0.12} ${x - r * 0.12} ${y - r * 0.25} ${x} ${y - r}Z`,
  ].join(' ');
}

function ellipsePoint(rx: number, ry: number, angle: number, t: number) {
  const a = (angle * Math.PI) / 180;
  const theta = (t * Math.PI) / 180;
  const x = rx * Math.cos(theta);
  const y = ry * Math.sin(theta);
  return [
    x * Math.cos(a) - y * Math.sin(a),
    x * Math.sin(a) + y * Math.cos(a),
  ] as const;
}

function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

interface Planet {
  ang: number;
  rx: number;
  ry: number;
  t: number;
  r: number;
  color: string;
  speed: number;
}

const PLANETS: Planet[] = [
  { ang: -22, rx: 330, ry: 150, t: 32, r: 4.2, color: GOLD, speed: 0.05 },
  { ang: -22, rx: 330, ry: 150, t: 204, r: 3.0, color: ROSE, speed: -0.034 },
  { ang: 29, rx: 318, ry: 116, t: 112, r: 3.4, color: IVORY, speed: 0.03 },
  { ang: 8, rx: 356, ry: 210, t: 282, r: 2.6, color: GOLD, speed: -0.058 },
  { ang: -22, rx: 330, ry: 150, t: 132, r: 2.2, color: GOLD, speed: 0.04 },
];

const TWINKLE_STARS = (() => {
  const rand = seeded(5);
  return Array.from({ length: 46 }, () => {
    const ang = rand() * Math.PI * 2;
    const rad = 190 + rand() * 112;
    const x = 340 + Math.cos(ang) * rad;
    const y = 340 + Math.sin(ang) * rad;
    return {
      x,
      y,
      r: [0.7, 0.9, 1.1, 1.4, 1.8][Math.floor(rand() * 5)],
      opacity: [0.28, 0.38, 0.5, 0.62][Math.floor(rand() * 4)],
      dur: 4.2 + rand() * 4.3,
      delay: -rand() * 8,
    };
  });
})();

const SPARKS: Array<[number, number, number, number]> = [
  [95, 160, 7, 0.75],
  [120, 110, 3.5, 0.55],
  [165, 190, 3, 0.5],
  [585, 120, 6.5, 0.7],
  [610, 180, 3, 0.55],
  [555, 205, 2.5, 0.45],
  [610, 505, 5, 0.6],
  [120, 585, 4, 0.55],
  [82, 470, 2.5, 0.45],
  [600, 360, 3, 0.5],
  [74, 300, 3.5, 0.5],
];

const CONSTELLATION_PATH =
  'M95 160 L120 110 L165 190 M585 120 L610 180 L555 205 M610 505 L588 545 L560 560';

function twinkleStyle(dur: number, delay: number): CSSProperties {
  return {
    '--dur': `${dur.toFixed(2)}s`,
    '--delay': `${delay.toFixed(2)}s`,
  } as CSSProperties;
}

function sectorPath(k: number): string {
  const rIn = 286;
  const rOut = 312;
  const a1 = ((k * 30 - 13) * Math.PI) / 180;
  const a2 = ((k * 30 + 13) * Math.PI) / 180;
  const sx1 = 340 + Math.sin(a1) * rIn;
  const sy1 = 340 - Math.cos(a1) * rIn;
  const sx2 = 340 + Math.sin(a2) * rOut;
  const sy2 = 340 - Math.cos(a2) * rOut;
  const sx3 = 340 + Math.sin(a2) * rIn;
  const sy3 = 340 - Math.cos(a2) * rIn;
  const sx4 = 340 + Math.sin(a1) * rOut;
  const sy4 = 340 - Math.cos(a1) * rOut;
  return [
    `M${sx1.toFixed(2)} ${sy1.toFixed(2)}`,
    `L${sx4.toFixed(2)} ${sy4.toFixed(2)}`,
    `A ${rOut} ${rOut} 0 0 1 ${sx2.toFixed(2)} ${sy2.toFixed(2)}`,
    `L${sx3.toFixed(2)} ${sy3.toFixed(2)}`,
    `A ${rIn} ${rIn} 0 0 0 ${sx1.toFixed(2)} ${sy1.toFixed(2)} Z`,
  ].join(' ');
}

const OrreryPlanets = memo(function OrreryPlanets({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const refs = useRef<Array<SVGGElement | null>>([]);

  useEffect(() => {
    if (
      reducedMotion ||
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const current = PLANETS.map((planet) => ({ ...planet }));
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 50);
      last = now;
      current.forEach((planet, index) => {
        planet.t += planet.speed * dt * 0.06;
        const [x, y] = ellipsePoint(planet.rx, planet.ry, planet.ang, planet.t);
        refs.current[index]?.setAttribute(
          'transform',
          `translate(${(340 + x).toFixed(2)} ${(340 + y).toFixed(2)})`
        );
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  return (
    <>
      {PLANETS.map((planet, index) => {
        const [x, y] = ellipsePoint(planet.rx, planet.ry, planet.ang, planet.t);
        return (
          <g
            key={index}
            className="obs-planet"
            ref={(el) => {
              refs.current[index] = el;
            }}
            transform={`translate(${(340 + x).toFixed(2)} ${(340 + y).toFixed(2)})`}
          >
            <circle r={planet.r} fill={planet.color} opacity="0.92" />
            <circle
              r={planet.r + 4.2}
              fill="none"
              stroke={planet.color}
              strokeWidth="0.45"
              opacity="0.26"
            />
            <circle
              r={planet.r + 9}
              fill="none"
              stroke={planet.color}
              strokeWidth="0.35"
              opacity="0.1"
            />
          </g>
        );
      })}
    </>
  );
});

export interface OrreryDialProps {
  counts?: number[];
}

export default function OrreryDial({ counts = [] }: OrreryDialProps) {
  const { reducedMotion } = useSettings();
  const { t } = useTranslation();
  const year = useMemo(() => new Date().getFullYear(), []);
  const safeCounts = useMemo(
    () => Array.from({ length: 12 }, (_, index) => counts[index] ?? 0),
    [counts]
  );
  const [active, setActive] = useState<number | null>(null);
  const dragging = useRef(false);
  const touched = useRef(false);
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!touched.current) setActive(new Date().getMonth());
  }, []);

  const select = (month: number) => {
    touched.current = true;
    setActive(((month % 12) + 12) % 12);
  };

  const updateFromPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = layerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angle = Math.atan2(event.clientX - cx, -(event.clientY - cy));
    let deg = (angle * 180) / Math.PI;
    if (deg < 0) deg += 360;
    select(Math.round(deg / 30) % 12);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    updateFromPointer(event);
    event.stopPropagation();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    updateFromPointer(event);
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const current = active ?? new Date().getMonth();
    let next: number | null = null;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = current - 1;
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = current + 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = 11;
    if (next === null) return;
    event.preventDefault();
    select(next);
  };

  const selected = active;
  const selectedCount = selected === null ? 0 : safeCounts[selected];
  const selectedLabel =
    selected === null
      ? ''
      : `${MONTHS_FULL[selected]} ${year}, ${selectedCount} ${t.footer.devLog}`;

  return (
    <>
      <div className="obs-orrery" aria-hidden="true">
        <svg viewBox="0 0 680 680" focusable="false">
          <circle cx="340" cy="340" r="312" fill="none" stroke={GOLD} strokeWidth="1.2" opacity="0.6" />
          <circle cx="340" cy="340" r="305" fill="none" stroke={GOLD} strokeWidth="6" opacity="0.045" />
          <circle cx="340" cy="340" r="305" fill="none" stroke={GOLD} strokeWidth="0.6" opacity="0.4" />
          <circle
            cx="340"
            cy="340"
            r="284"
            fill="none"
            stroke={GOLD}
            strokeWidth="0.8"
            strokeDasharray="1 7"
            opacity="0.5"
          />
          <circle cx="340" cy="340" r="176" fill="none" stroke={GOLD} strokeWidth="8" opacity="0.04" />
          <circle cx="340" cy="340" r="176" fill="none" stroke={GOLD} strokeWidth="0.8" opacity="0.45" />

          {Array.from({ length: 72 }, (_, index) => {
            const deg = index * 5;
            const major = deg % 30 === 0;
            const mid = deg % 15 === 0;
            const rIn = major ? 286 : mid ? 298 : 305;
            return (
              <line
                key={deg}
                x1="340"
                y1="28"
                x2="340"
                y2={340 - rIn}
                stroke={GOLD}
                strokeWidth={major ? 1.3 : 0.8}
                opacity={major ? 0.75 : mid ? 0.5 : 0.28}
                transform={`rotate(${deg} 340 340)`}
              />
            );
          })}

          <ellipse
            cx="340"
            cy="340"
            rx="330"
            ry="150"
            fill="none"
            stroke={GOLD}
            strokeWidth="1"
            opacity="0.36"
            transform="rotate(-22 340 340)"
          />
          <ellipse
            cx="340"
            cy="340"
            rx="318"
            ry="116"
            fill="none"
            stroke={GOLD}
            strokeWidth="8"
            opacity="0.035"
            transform="rotate(29 340 340)"
          />
          <ellipse
            cx="340"
            cy="340"
            rx="318"
            ry="116"
            fill="none"
            stroke={GOLD}
            strokeWidth="0.8"
            opacity="0.3"
            transform="rotate(29 340 340)"
          />
          <ellipse
            cx="340"
            cy="340"
            rx="356"
            ry="210"
            fill="none"
            stroke={ROSE}
            strokeWidth="0.55"
            opacity="0.22"
            transform="rotate(8 340 340)"
          />

          <OrreryPlanets reducedMotion={reducedMotion} />

          {TWINKLE_STARS.map((star, index) => (
            <circle
              key={index}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill={GOLD}
              opacity={star.opacity}
              className="obs-twinkle"
              style={twinkleStyle(star.dur, star.delay)}
            />
          ))}

          {SPARKS.map(([x, y, r, opacity], index) => (
            <path
              key={index}
              d={starPath(x, y, r)}
              fill={GOLD}
              opacity={opacity}
              className="obs-twinkle"
              style={twinkleStyle(4.5 + (index % 4) * 0.9, -(index * 0.7))}
            />
          ))}
          <path d={CONSTELLATION_PATH} fill="none" stroke={GOLD} strokeWidth="0.7" opacity="0.35" />

          <path
            d={starPath(128, 566, 9)}
            fill={GOLD}
            opacity="0.8"
            className="obs-twinkle"
            style={twinkleStyle(5.8, -1.3)}
          />
          <path d={starPath(128, 566, 3.4)} fill={IVORY} opacity="0.95" />
          <circle
            cx="128"
            cy="566"
            r="15"
            fill="none"
            stroke={GOLD}
            strokeWidth="0.55"
            opacity="0.35"
            strokeDasharray="1 4"
            className="obs-pulse"
          />

          {Array.from({ length: 12 }, (_, index) => (
            <path
              key={index}
              className={`obs-sector${selected === index ? ' is-active' : ''}`}
              d={sectorPath(index)}
            />
          ))}

          <g
            className="obs-needle"
            style={{ transform: `rotate(${(selected ?? 0) * 30}deg)` }}
          >
            <line x1="340" y1="198" x2="340" y2="304" stroke={GOLD} strokeWidth="1" opacity="0.72" />
            <path
              d="M340 14 L346.5 26 L340 38 L333.5 26 Z"
              fill={GOLD}
              opacity="0.92"
            />
            <circle cx="340" cy="198" r="2.4" fill={GOLD} opacity="0.9" />
          </g>

          {Array.from({ length: 12 }, (_, index) => {
            const count = safeCounts[index];
            const has = count > 0;
            const isActive = selected === index;
            const a = ((index * 30 - 90) * Math.PI) / 180;
            const labelX = 340 + Math.cos(a) * 262;
            const labelY = 340 + Math.sin(a) * 262;
            const starX = 340 + Math.cos(a) * 236;
            const starY = 340 + Math.sin(a) * 236;
            const radius = has ? 2.4 + Math.sqrt(count) * 0.6 : 1.1;
            const fill = isActive ? VERM : GOLD;
            return (
              <g
                key={index}
                className={`obs-month${isActive ? ' is-active' : ''}`}
                data-month={index}
                data-count={count}
              >
                <text
                  x={labelX.toFixed(1)}
                  y={labelY.toFixed(1)}
                  fill={fill}
                  opacity={isActive ? 0.95 : has ? 0.82 : 0.3}
                  fontFamily="Georgia, serif"
                  fontSize="8.8"
                  letterSpacing="1.1"
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {MONTHS[index]}
                </text>
                {has ? (
                  <path d={starPath(starX, starY, radius)} fill={fill} opacity="0.9" className="obs-star" />
                ) : (
                  <circle
                    className="obs-star"
                    cx={starX.toFixed(1)}
                    cy={starY.toFixed(1)}
                    r={radius}
                    fill={GOLD}
                    opacity="0.28"
                  />
                )}
                <circle
                  className="obs-star-ring"
                  cx={starX.toFixed(1)}
                  cy={starY.toFixed(1)}
                  r={(radius + 4.6).toFixed(1)}
                  fill="none"
                  stroke={GOLD}
                  strokeWidth="0.7"
                  opacity="0"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {selected !== null && (
        <div className="obs-dial-readout" aria-hidden="true">
          <strong>{MONTHS[selected]}</strong> · {selectedCount} {t.footer.devLog}
        </div>
      )}
      <div className="obs-dial-hint" aria-hidden="true">
        {t.settings.orreryDialHint}
      </div>
      <div
        ref={layerRef}
        className="obs-dial-layer"
        role="slider"
        tabIndex={0}
        aria-label={t.settings.orreryDialAria}
        aria-valuemin={0}
        aria-valuemax={11}
        aria-valuenow={selected ?? 0}
        aria-valuetext={selectedLabel || undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={handleKeyDown}
      />
    </>
  );
}
