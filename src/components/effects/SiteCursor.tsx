'use client';

/**
 * 全站桌面鼠标光环。
 *
 * 原生指针始终保留：光环只负责提示当前可交互对象，不接管点击，
 * 也不用高频 React state 或弹簧动画，触摸设备与减少动效时直接不渲染。
 */

import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '@/lib/performance';

type CursorState = 'idle' | 'hover' | 'text';

function cursorStateFor(target: EventTarget | null): CursorState {
  if (!(target instanceof Element)) return 'idle';
  if (
    target.closest(
      'input[type="text"], input[type="search"], input[type="email"], input[type="number"], input[type="password"], input[type="url"], textarea, [contenteditable="true"]',
    )
  ) {
    return 'text';
  }
  if (target.closest('a, button, [role="button"], summary, label, select, [data-cursor="hover"]')) {
    return 'hover';
  }
  return 'idle';
}

export function SiteCursor() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const ringRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(any-pointer: fine)');
    const update = () => setEnabled(query.matches && !prefersReducedMotion);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!enabled) return;
    const ring = ringRef.current;
    if (!ring) return;

    let frame = 0;
    let x = 0;
    let y = 0;

    const paint = () => {
      frame = 0;
      ring.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      x = event.clientX;
      y = event.clientY;
      ring.dataset.visible = 'true';
      if (!frame) frame = window.requestAnimationFrame(paint);
    };

    const handleOver = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      ring.dataset.state = cursorStateFor(event.target);
    };

    const hide = () => {
      ring.dataset.visible = 'false';
    };
    const show = () => {
      ring.dataset.visible = 'true';
    };
    const press = () => {
      ring.dataset.pressed = 'true';
    };
    const release = () => {
      ring.dataset.pressed = 'false';
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerover', handleOver, { passive: true });
    document.documentElement.addEventListener('pointerenter', show);
    document.documentElement.addEventListener('pointerleave', hide);
    window.addEventListener('pointerdown', press, { passive: true });
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('blur', hide);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerover', handleOver);
      document.documentElement.removeEventListener('pointerenter', show);
      document.documentElement.removeEventListener('pointerleave', hide);
      window.removeEventListener('pointerdown', press);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('blur', hide);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={ringRef}
      className="ff-pointer-ring"
      data-state="idle"
      data-visible="false"
      data-pressed="false"
      aria-hidden="true"
    />
  );
}
