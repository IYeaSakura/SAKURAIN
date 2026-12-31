'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

import { useImagePreview } from '@/contexts/ImagePreviewContext';
import { optimizedImageUrl, originalImageUrl } from '@/lib/image';
import { Spinner } from '@/components/ui/spinner';

interface ImageModalProps {
  /** 原图地址。 */
  imageUrl: string;
  /** 压缩版地址；不传就用原图。 */
  previewUrl?: string;
  alt?: string;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 6;
const DOUBLE_TAP_SCALE = 2.5;

function clampScale(value: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
}

export function ImageModal({ imageUrl, previewUrl, alt = '', onClose }: ImageModalProps) {
  const original = originalImageUrl(imageUrl);
  const preview = previewUrl ?? imageUrl;

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [showOriginal, setShowOriginal] = useState(false);
  const [originalLoaded, setOriginalLoaded] = useState(false);
  const [showToolbar, setShowToolbar] = useState(true);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{
    mode: 'pan' | 'pinch';
    startScale: number;
    startOffset: { x: number; y: number };
    startDistance: number;
    startMid: { x: number; y: number };
    last: { x: number; y: number };
  } | null>(null);
  const lastTap = useRef(0);
  const toolbarTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { setIsPreviewOpen } = useImagePreview();

  const wakeToolbar = useCallback(() => {
    setShowToolbar(true);
    if (toolbarTimer.current) clearTimeout(toolbarTimer.current);
    toolbarTimer.current = setTimeout(() => setShowToolbar(false), 3200);
  }, []);

  const resetView = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  /** 以某个屏幕点为锚做缩放，缩放后该点下的内容不动。 */
  const zoomTo = useCallback(
    (nextScale: number, clientX?: number, clientY?: number) => {
      const target = clampScale(nextScale);
      const stage = stageRef.current;

      if (!stage || clientX === undefined || clientY === undefined) {
        setScale(target);
        if (target === MIN_SCALE) setOffset({ x: 0, y: 0 });
        wakeToolbar();
        return;
      }

      const rect = stage.getBoundingClientRect();
      const cx = clientX - rect.left - rect.width / 2;
      const cy = clientY - rect.top - rect.height / 2;
      const ratio = target / scale;
      setOffset((prev) =>
        target === MIN_SCALE
          ? { x: 0, y: 0 }
          : {
              x: cx - (cx - prev.x) * ratio,
              y: cy - (cy - prev.y) * ratio,
            }
      );
      setScale(target);
      wakeToolbar();
    },
    [scale, wakeToolbar]
  );

  useEffect(() => {
    wakeToolbar();
    return () => {
      if (toolbarTimer.current) clearTimeout(toolbarTimer.current);
    };
  }, [wakeToolbar]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === '0') resetView();
      if (event.key === '+' || event.key === '=') zoomTo(scale * 1.25);
      if (event.key === '-') zoomTo(scale / 1.25);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, resetView, scale, zoomTo]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    setIsPreviewOpen(true);
    return () => {
      document.body.style.overflow = '';
      setIsPreviewOpen(false);
    };
  }, [setIsPreviewOpen]);

  // 滚轮缩放：以鼠标位置为锚点
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY > 0 ? 0.9 : 1.1;
      zoomTo(scale * factor, event.clientX, event.clientY);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [scale, zoomTo]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    wakeToolbar();

    if (pointers.current.size === 1) {
      gesture.current = {
        mode: 'pan',
        startScale: scale,
        startOffset: { ...offset },
        startDistance: 0,
        startMid: { x: event.clientX, y: event.clientY },
        last: { x: event.clientX, y: event.clientY },
      };
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = {
        mode: 'pinch',
        startScale: scale,
        startOffset: { ...offset },
        startDistance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        startMid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        last: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      };
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const current = gesture.current;

    if (current.mode === 'pan' && pointers.current.size === 1) {
      setOffset({
        x: current.startOffset.x + (event.clientX - current.last.x),
        y: current.startOffset.y + (event.clientY - current.last.y),
      });
      return;
    }

    if (current.mode === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const nextScale = clampScale((current.startScale * distance) / current.startDistance);
      const ratio = nextScale / current.startScale;
      setOffset({
        x: (mid.x - current.startMid.x) + current.startOffset.x * ratio,
        y: (mid.y - current.startMid.y) + current.startOffset.y * ratio,
      });
      setScale(nextScale);
    }
  };

  const endPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) {
      gesture.current = null;
      return;
    }
    if (pointers.current.size === 1) {
      const [only] = [...pointers.current.values()];
      gesture.current = {
        mode: 'pan',
        startScale: scale,
        startOffset: { ...offset },
        startDistance: 0,
        startMid: { x: only.x, y: only.y },
        last: { x: only.x, y: only.y },
      };
    }
  };

  const handleTap = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointers.current.size > 0) return;
    // 点在图片之外（舞台空白处）直接关闭
    if (event.target === event.currentTarget) {
      onClose();
      return;
    }
    const now = Date.now();
    if (now - lastTap.current < 280) {
      lastTap.current = 0;
      zoomTo(scale > 1 ? MIN_SCALE : DOUBLE_TAP_SCALE, event.clientX, event.clientY);
    } else {
      lastTap.current = now;
    }
  };

  const toggleOriginal = () => {
    setShowOriginal((prev) => !prev);
    wakeToolbar();
  };

  // 挂到 body：文章正文里有多层 transform/filter，会把 fixed 模态困在自己的层叠上下文里
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[300] flex flex-col bg-black/90 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={alt || '图片预览'}
    >
      {/* 顶部工具栏 */}
      <div
        className={`pointer-events-auto absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-black/70 px-2 py-1.5 text-white shadow-lg backdrop-blur-md transition-all duration-300 ${
          showToolbar ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3 opacity-0'
        }`}
      >
        <button
          type="button"
          aria-label="缩小"
          onClick={() => zoomTo(scale / 1.25)}
          className="rounded-full p-2 transition-colors hover:bg-white/15"
        >
          <ZoomOut className="h-5 w-5" />
        </button>
        <span className="min-w-[52px] text-center font-mono text-xs tabular-nums">
          {Math.round(scale * 100)}%
        </span>
        <button
          type="button"
          aria-label="放大"
          onClick={() => zoomTo(scale * 1.25)}
          className="rounded-full p-2 transition-colors hover:bg-white/15"
        >
          <ZoomIn className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="重置"
          onClick={resetView}
          className="rounded-full p-2 transition-colors hover:bg-white/15"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <div className="mx-1 h-6 w-px bg-white/15" />

        <button
          type="button"
          onClick={toggleOriginal}
          disabled={original === preview}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs transition-colors hover:bg-white/15 disabled:opacity-40 ${
            showOriginal ? 'bg-white/20' : ''
          }`}
        >
          {showOriginal && !originalLoaded ? (
            <Spinner size={4} />
          ) : (
            <ImageIcon className="h-4 w-4" />
          )}
          {showOriginal ? '查看压缩图' : '查看原图'}
        </button>

        <a
          href={original}
          download
          aria-label="下载原图"
          className="rounded-full p-2 transition-colors hover:bg-white/15"
          onClick={(event) => event.stopPropagation()}
        >
          <Download className="h-4 w-4" />
        </a>

        <button
          type="button"
          aria-label="关闭"
          onClick={onClose}
          className="rounded-full p-2 transition-colors hover:bg-white/15"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* 图片舞台 */}
      <div
        ref={stageRef}
        className="relative flex h-full w-full touch-none items-center justify-center overflow-hidden"
        style={{ cursor: scale > 1 ? 'grab' : 'zoom-in' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onPointerLeave={endPointer}
        onClick={handleTap}
      >
        <div
          className="relative select-none"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: gesture.current ? 'none' : 'transform 0.16s ease-out',
            willChange: 'transform',
          }}
        >
          {/* 压缩版始终作为底图，切原图时叠在上面，避免闪白 */}
          <img
            src={preview}
            alt={alt}
            draggable={false}
            className="max-h-[84vh] max-w-[92vw] object-contain transition-opacity duration-200"
            style={{ opacity: showOriginal ? 0 : 1 }}
          />
          {showOriginal && (
            <img
              src={original}
              alt={alt}
              draggable={false}
              onLoad={() => setOriginalLoaded(true)}
              onError={() => setOriginalLoaded(true)}
              className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${
                originalLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>
      </div>

      {/* 底部提示 */}
      <div
        className={`pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-4 text-center text-[11px] tracking-wide text-white/55 transition-opacity duration-300 ${
          showToolbar ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <span className="sm:hidden">双指缩放 · 双击放大 · 拖动平移</span>
        <span className="hidden sm:inline">滚轮缩放 · 拖拽移动 · 双击放大 · ESC 关闭</span>
      </div>

    </div>,
    document.body
  );
}

// 正文里可点击的图片：列表用压缩版，点开查看器再决定要不要看原图
export function ClickableImage({ src, alt }: { src?: string; alt?: string }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!src) return null;

  return (
    <>
      {/* 使用 span + display:block 而非 div：markdown 图片常位于 <p> 内，
          div 会造成 <p> 非法嵌套（div-in-p 水合错误）；span 是合法 phrasing content */}
      <span className="my-4 block max-w-full overflow-x-auto">
        <img
          src={optimizedImageUrl(src)}
          alt={alt || ''}
          loading="lazy"
          decoding="async"
          className="max-w-full cursor-zoom-in rounded-lg transition-opacity hover:opacity-90"
          onClick={() => setIsModalOpen(true)}
        />
      </span>
      {isModalOpen && (
        <ImageModal
          imageUrl={src}
          previewUrl={optimizedImageUrl(src)}
          alt={alt}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </>
  );
}
