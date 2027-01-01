'use client';

/**
 * 带缓存的 <img>：进入视口附近才读取图片，优先走 Cache Storage，
 * 不允许跨域读取或缓存不可用时自动回退到原始 URL。
 */

import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';
import { getCachedImageUrl, loadImageCached } from '@/lib/image-cache';

interface CachedImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  /** 跳过视口检测立即加载，适用于头像等首屏可见图片。 */
  eager?: boolean;
}

export function CachedImage({ src, alt = '', eager = false, onError, ...rest }: CachedImageProps) {
  const [visible, setVisible] = useState(eager);
  const [resolved, setResolved] = useState<string | null>(() => getCachedImageUrl(src) ?? null);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setFailed(false);
    setResolved(getCachedImageUrl(src) ?? null);
    if (eager) {
      setVisible(true);
      return;
    }
    const el = imgRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [src, eager]);

  useEffect(() => {
    if (!visible || resolved || failed) return;
    let cancelled = false;
    loadImageCached(src)
      .then((url) => {
        if (!cancelled) setResolved(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, resolved, failed, src]);

  const finalSrc = failed ? src : (resolved ?? undefined);

  return (
    <img
      ref={imgRef}
      alt={alt}
      src={finalSrc}
      onError={(event) => {
        if (!failed && src) {
          setFailed(true);
        }
        onError?.(event);
      }}
      {...rest}
    />
  );
}
