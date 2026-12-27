'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';

type OrbitShape = 'circle' | 'ellipse';

interface OrbitStar {
  id: string;
  orbit: OrbitShape;
  phase: number;
  period: number;
  size: number;
  tail: number;
  flare?: boolean;
  rgb: string;
}

const TAU = Math.PI * 2;

/* 这两个比例必须和 globals.css 里的 ff-art-orbit-a/b 保持一致。 */
const CIRCLE_RADIUS = 0.525;
const ELLIPSE_RX = 0.6325;
const ELLIPSE_RY = 0.284;
const ELLIPSE_TILT = (-20.6 * Math.PI) / 180;

const STARS: OrbitStar[] = [
  { id: 'c1', orbit: 'circle', phase: 0.38, period: 46, size: 2.6, tail: 22, flare: true, rgb: '216,234,255' },
  { id: 'c2', orbit: 'circle', phase: 1.22, period: 46, size: 1.5, tail: 12, rgb: '196,223,255' },
  { id: 'c3', orbit: 'circle', phase: 2.15, period: 46, size: 2.2, tail: 18, rgb: '255,236,246' },
  { id: 'c4', orbit: 'circle', phase: 3.05, period: 46, size: 1.4, tail: 0, rgb: '205,229,255' },
  { id: 'c5', orbit: 'circle', phase: 4.12, period: 46, size: 2.4, tail: 20, flare: true, rgb: '222,238,255' },
  { id: 'c6', orbit: 'circle', phase: 5.15, period: 46, size: 1.5, tail: 10, rgb: '190,218,255' },
  { id: 'e1', orbit: 'ellipse', phase: 0.3, period: -68, size: 2.5, tail: 18, flare: true, rgb: '227,239,255' },
  { id: 'e2', orbit: 'ellipse', phase: 1.05, period: -68, size: 1.5, tail: 0, rgb: '203,226,255' },
  { id: 'e3', orbit: 'ellipse', phase: 1.95, period: -68, size: 2.2, tail: 20, rgb: '255,231,245' },
  { id: 'e4', orbit: 'ellipse', phase: 2.95, period: -68, size: 1.6, tail: 12, rgb: '195,221,255' },
  { id: 'e5', orbit: 'ellipse', phase: 3.95, period: -68, size: 2.4, tail: 18, flare: true, rgb: '219,235,255' },
  { id: 'e6', orbit: 'ellipse', phase: 4.98, period: -68, size: 1.4, tail: 0, rgb: '205,227,255' },
];

export function OrbitField() {
  const fieldRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;

    const stars = Array.from(field.querySelectorAll<HTMLElement>('.ff-orbit-star'));
    if (!stars.length) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const startedAt = performance.now();
    let width = field.clientWidth;
    let raf = 0;

    const draw = (time: number) => {
      if (!width) return;
      const elapsed = (time - startedAt) / 1000;
      const cosTilt = Math.cos(ELLIPSE_TILT);
      const sinTilt = Math.sin(ELLIPSE_TILT);

      for (const node of stars) {
        const orbit = node.dataset.orbit === 'ellipse' ? 'ellipse' : 'circle';
        const phase = Number(node.dataset.phase ?? 0);
        const period = Number(node.dataset.period ?? 1) || 1;
        const theta = phase + (elapsed * TAU) / period;
        const direction = period < 0 ? -1 : 1;
        const sin = Math.sin(theta);
        const cos = Math.cos(theta);

        let x: number;
        let y: number;
        let vx: number;
        let vy: number;

        if (orbit === 'circle') {
          const radius = width * CIRCLE_RADIUS;
          x = cos * radius;
          y = sin * radius;
          vx = -sin * radius * direction;
          vy = cos * radius * direction;
        } else {
          const rx = width * ELLIPSE_RX;
          const ry = width * ELLIPSE_RY;
          const ex = cos * rx;
          const ey = sin * ry;
          const evx = -sin * rx * direction;
          const evy = cos * ry * direction;
          x = ex * cosTilt - ey * sinTilt;
          y = ex * sinTilt + ey * cosTilt;
          vx = evx * cosTilt - evy * sinTilt;
          vy = evx * sinTilt + evy * cosTilt;
        }

        const angle = Math.atan2(vy, vx);
        node.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${angle}rad)`;
      }
    };

    const loop = (time: number) => {
      draw(time);
      raf = window.requestAnimationFrame(loop);
    };

    const restart = () => {
      window.cancelAnimationFrame(raf);
      raf = 0;
      width = field.clientWidth;
      draw(performance.now());
      if (!motionQuery.matches) raf = window.requestAnimationFrame(loop);
    };

    const observer = new ResizeObserver(() => {
      width = field.clientWidth;
      draw(performance.now());
    });

    observer.observe(field);
    motionQuery.addEventListener('change', restart);
    restart();

    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      motionQuery.removeEventListener('change', restart);
    };
  }, []);

  return (
    <div ref={fieldRef} className="ff-art-orbit-field" aria-hidden="true">
      {STARS.map((star) => {
        const style = {
          '--star-rgb': star.rgb,
          '--star-tail': `${star.tail}px`,
          width: star.size,
          height: star.size,
        } as CSSProperties;

        return (
          <span
            key={star.id}
            className="ff-orbit-star"
            style={style}
            data-orbit={star.orbit}
            data-phase={star.phase}
            data-period={star.period}
            data-flare={star.flare ? 'true' : undefined}
          />
        );
      })}
    </div>
  );
}
