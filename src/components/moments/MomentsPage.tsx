'use client';

/**
 * Moments page —— WeChat Moments-style gallery timeline.
 *
 * Moments are grouped into a single-column feed where each entry has an avatar,
 * nickname, caption and image grid. Tapping any image opens the lightbox viewer.
 */

import { useEffect, useMemo, useState } from 'react';
import { PIXEL_BORDER, PIXEL_SHADOW } from '@/utils/styles';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Camera, X, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useAnimationEnabled,
  useDocumentTitle,
  useNavigation,
  useTranslation,
} from '@/hooks';
import type { MomentData, MomentEntry, MomentImage } from '@/types';
import { PageLoader } from '@/components/ui/page-loader';
import { CachedImage } from '@/components/ui/CachedImage';
import { fetchMoments } from '@/lib/api/moments';
import { fetchSiteData } from '@/lib/api/site';
import { Footer } from '@/components/sections/Footer';
import type { SiteData } from '@/types';

const AVATAR_SRC = '/image/whale-girl-05902477.webp';
const NICKNAME = 'Hosakii.Wayn';

interface MomentsPageProps {
  /** 构建期读到的动态数据，用于静态导出首屏；没有时由客户端自行拉取。 */
  initialData?: MomentData;
  /** 构建期读到的页脚信息。 */
  initialFooter?: SiteData['footer'] | null;
}

export function MomentsPage({ initialData, initialFooter }: MomentsPageProps = {}) {
  const animationEnabled = useAnimationEnabled();
  const { navigateTo } = useNavigation();
  const { t, locale } = useTranslation();
  const [data, setData] = useState<MomentData | null>(initialData ?? null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [footer, setFooter] = useState<SiteData['footer'] | null>(initialFooter ?? null);

  useEffect(() => {
    fetchMoments(setData)
      .then(setData)
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetchSiteData((fresh) => setFooter(fresh.footer))
      .then((fresh) => setFooter(fresh.footer))
      .catch(() => undefined);
  }, []);

  // 标题与简介来自后端，只有中文一份；英文界面走 i18n，避免中英文混排
  const isZh = locale === 'zh';
  const pageTitle = isZh ? data?.title : data?.titleEn || t.moments.title;
  const pageDescription = isZh
    ? data?.description
    : data?.descriptionEn || t.moments.description;

  useDocumentTitle(pageTitle ? `${pageTitle} | SAKURAIN` : null);

  const entries = useMemo(() => {
    const list = data?.entries ?? [];
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }, [data]);

  const allPhotos = useMemo(() => {
    return entries.flatMap((entry) => entry.photos);
  }, [entries]);

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);

  const prevPhoto = () => {
    if (lightboxIndex === null) return;
    setLightboxIndex((lightboxIndex - 1 + allPhotos.length) % allPhotos.length);
  };

  const nextPhoto = () => {
    if (lightboxIndex === null) return;
    setLightboxIndex((lightboxIndex + 1) % allPhotos.length);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') prevPhoto();
      if (e.key === 'ArrowRight') nextPhoto();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, allPhotos.length]);

  if (!data) {
    return <PageLoader />;
  }

  return (
    <div className="ff-moments min-h-screen">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-24 lg:py-28">
        {/* Header */}
        <motion.header
          initial={animationEnabled ? { opacity: 0, y: 16 } : undefined}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-10"
        >
          <button
            onClick={() => navigateTo('/')}
            className="inline-flex items-center gap-2 px-2 py-1 rounded-sm text-xs font-bold uppercase tracking-wider transition-opacity hover:opacity-70 mb-6"
            style={{ color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}
          >
            <ArrowLeft className="w-4 h-4" />
            {t.moments.backToHome}
          </button>
          <div className="flex items-center gap-3 mb-3">
            <Camera className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
            <h1
              className="hero-mark font-bold"
              style={{
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-pixel)',
                // 全局的 h1 规则比 Tailwind 的 text-* 优先级高，这里直接写死字号
                fontSize: 'clamp(1.7rem, 2.8vw, 2.1rem)',
                lineHeight: 1.15,
              }}
            >
              {pageTitle}
            </h1>
          </div>
          <p className="text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
            {pageDescription}
          </p>
          <div className="ff-moments-readout" style={{ display: 'none' }}>
            <span>
              <em>Entries</em>
              <strong>{String(entries.length).padStart(2, '0')}</strong>
            </span>
            <span>
              <em>Photos</em>
              <strong>{String(allPhotos.length).padStart(2, '0')}</strong>
            </span>
            <span>
              <em>Latest</em>
              <strong>{entries[0]?.date.slice(0, 10) ?? '—'}</strong>
            </span>
          </div>
        </motion.header>

        {/* Moments feed */}
        {entries.length === 0 ? (
          <div
            className="p-8 text-center text-sm rounded-sm"
            style={{
              background: 'var(--bg-secondary)',
              border: PIXEL_BORDER,
              boxShadow: PIXEL_SHADOW,
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
            }}
          >
            {t.moments.noMoments}
          </div>
        ) : (
          <div className="space-y-8">
            {entries.map((entry, entryIndex) => (
              <MomentEntry
                key={entry.id}
                entry={entry}
                entryIndex={entryIndex}
                animationEnabled={animationEnabled}
                allPhotos={allPhotos}
                onOpen={openLightbox}
              />
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-8"
            style={{ background: 'rgba(0,0,0,0.92)' }}
            onClick={closeLightbox}
          >
            <button
              onClick={closeLightbox}
              className="absolute top-4 right-4 p-2 border-2"
              style={{
                background: 'var(--bg-secondary)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              aria-label={t.common.close}
            >
              <X className="w-5 h-5" />
            </button>

            {allPhotos.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    prevPhoto();
                  }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 p-2 border-2 hidden sm:block"
                  style={{
                    background: 'var(--bg-secondary)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                  aria-label={t.moments.previousMoment}
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    nextPhoto();
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-2 border-2 hidden sm:block"
                  style={{
                    background: 'var(--bg-secondary)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                  aria-label={t.moments.nextMoment}
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}

            <motion.div
              key={lightboxIndex}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="max-w-5xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <CachedImage
                src={allPhotos[lightboxIndex].src}
                alt=""
                className="w-full max-h-[80vh] object-contain border-2"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {footer && <Footer data={footer} />}
    </div>
  );
}

function MomentEntry({
  entry,
  entryIndex,
  animationEnabled,
  allPhotos,
  onOpen,
}: {
  entry: MomentEntry;
  entryIndex: number;
  animationEnabled: boolean;
  allPhotos: MomentImage[];
  onOpen: (globalIndex: number) => void;
}) {
  const { caption, date, photos, text } = entry;
  // 只显示原文：思源里写什么就显示什么，不再按界面语言切中英文
  const captionText = text || caption.zh || caption.en;

  return (
    <motion.article
      initial={animationEnabled ? { opacity: 0, y: 20 } : undefined}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: entryIndex * 0.05 }}
      className="flex gap-4 pb-8 border-b-2"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      {/* Avatar */}
      <div
        className="shrink-0 w-12 h-12 overflow-hidden rounded-full"
        style={{
          background: 'radial-gradient(circle at 50% 38%, #16233d 0%, #070d1c 62%, #040812 100%)',
          border: '1px solid color-mix(in srgb, var(--accent-primary) 48%, transparent)',
          boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.06), inset 0 0 14px rgba(1, 5, 18, 0.45)',
        }}
      >
        <CachedImage
          eager
          src={AVATAR_SRC}
          alt={NICKNAME}
          className="w-full h-full object-cover object-[50%_42%]"
        />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h2
          className="text-sm font-bold mb-1"
          style={{ color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}
        >
          {NICKNAME}
        </h2>
        <p className="text-xs mb-3" style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          {date}
        </p>

        {captionText && (
          <p className="text-sm mb-3 leading-relaxed" style={{ color: 'var(--text-primary)' }}>
            {captionText}
          </p>
        )}

        <PhotoGrid photos={photos} allPhotos={allPhotos} onOpen={onOpen} />

      </div>
    </motion.article>
  );
}

function PhotoGrid({
  photos,
  allPhotos,
  onOpen,
}: {
  photos: MomentImage[];
  allPhotos: MomentImage[];
  onOpen: (globalIndex: number) => void;
}) {
  const count = photos.length;

  const getGlobalIndex = (photo: MomentImage) => allPhotos.findIndex((p) => p.id === photo.id);

  if (count === 1) {
    return (
      <div
        className="cursor-pointer overflow-hidden rounded-sm max-w-[70%]"
        style={{ border: PIXEL_BORDER }}
        onClick={() => onOpen(getGlobalIndex(photos[0]))}
      >
        <CachedImage
          src={photos[0].src}
          alt=""
          loading="lazy"
          decoding="async"
          className="w-full h-auto object-cover hover:scale-105 transition-transform duration-300"
        />
      </div>
    );
  }

  if (count === 2) {
    return (
      <div className="grid grid-cols-2 gap-1 max-w-[80%]">
        {photos.map((photo) => (
          <div
            key={photo.id}
            className="cursor-pointer overflow-hidden rounded-sm aspect-square"
            style={{ border: PIXEL_BORDER }}
            onClick={() => onOpen(getGlobalIndex(photo))}
          >
            <CachedImage
              src={photo.src}
              alt=""
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            />
          </div>
        ))}
      </div>
    );
  }

  if (count === 4) {
    return (
      <div className="grid grid-cols-2 gap-1 max-w-[70%]">
        {photos.map((photo) => (
          <div
            key={photo.id}
            className="cursor-pointer overflow-hidden rounded-sm aspect-square"
            style={{ border: PIXEL_BORDER }}
            onClick={() => onOpen(getGlobalIndex(photo))}
          >
            <CachedImage
              src={photo.src}
              alt=""
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            />
          </div>
        ))}
      </div>
    );
  }

  // 3, 5-9 use a 3-column grid similar to WeChat Moments.
  return (
    <div className="grid grid-cols-3 gap-1 max-w-[70%]">
      {photos.map((photo) => (
        <div
          key={photo.id}
          className="cursor-pointer overflow-hidden rounded-sm aspect-square"
          style={{ border: PIXEL_BORDER }}
          onClick={() => onOpen(getGlobalIndex(photo))}
        >
          <CachedImage
            src={photo.src}
            alt=""
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
          />
        </div>
      ))}
    </div>
  );
}
