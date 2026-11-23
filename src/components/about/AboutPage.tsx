'use client';

/**
 * AboutPage —— 个人信息 + 本科期间奖项 + 本站技术栈。
 *
 * 只放事实，不写铺陈式的自我介绍。
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, ChevronLeft, ChevronRight, Trophy, Award, Star } from 'lucide-react';
import { PIXEL_BORDER, PIXEL_SHADOW } from '@/utils/styles';
import { useAnimationEnabled, useNavigation, useTranslation } from '@/hooks';
import { Footer } from '@/components/sections/Footer';
import { GithubIcon } from '@/components/ui/GithubIcon';
import type { SiteData } from '@/types';

const AWARD_ICONS = [Trophy, Award, Star];
const AWARD_IMAGES = ['/image/about/by2024.webp', '/image/about/by2025.webp', '/image/about/tzb.webp'];
const AWARD_ACCENTS = ['#fbbf24', '#c0c0c0', '#cd7f32'];

export default function AboutPage() {
  const animationEnabled = useAnimationEnabled();
  const { navigateTo } = useNavigation();
  const { t } = useTranslation();
  const [footerData, setFooterData] = useState<SiteData['footer'] | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [carouselInView, setCarouselInView] = useState(false);
  const carouselRef = useRef<HTMLElement | null>(null);

  // 只在轮播真的在屏幕里时才自动翻页，滚走了就停，别在看不见的地方空转
  useEffect(() => {
    const el = carouselRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setCarouselInView(entry.isIntersecting),
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    fetch('/data/site-data.json')
      .then((res) => res.json())
      .then((data: SiteData) => setFooterData(data.footer))
      .catch((err) => console.error('Failed to load footer data:', err));
  }, []);

  const slides = t.about.awards;

  useEffect(() => {
    if (!isAutoPlaying || !carouselInView) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isAutoPlaying, carouselInView, slides.length]);

  const goSlide = useCallback(
    (next: number) => setCurrentSlide((next + slides.length) % slides.length),
    [slides.length]
  );

  const fadeIn = (delay = 0) =>
    animationEnabled
      ? {
          initial: { opacity: 0, y: 16 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true },
          transition: { duration: 0.35, delay },
        }
      : {};

  return (
    <div className="min-h-screen">
      <div className="mx-auto w-full max-w-4xl px-4 pb-24 pt-[calc(6rem+env(safe-area-inset-top,0px))] sm:px-6 lg:px-8 lg:pt-[calc(7rem+env(safe-area-inset-top,0px))]">
        <button
          onClick={() => navigateTo('/')}
          className="mb-10 inline-flex items-center gap-2 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
          style={{
            border: PIXEL_BORDER,
            background: 'var(--bg-secondary)',
            color: 'var(--accent-primary)',
            boxShadow: PIXEL_SHADOW,
          }}
        >
          <ChevronLeft className="h-4 w-4" />
          {t.about.backToHome}
        </button>

        {/* 个人信息 */}
        <motion.section {...fadeIn(0)} className="mb-14">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
            <div
              className="w-fit shrink-0 self-start p-1.5"
              style={{ background: 'var(--bg-secondary)', border: PIXEL_BORDER, boxShadow: PIXEL_SHADOW }}
            >
              <img
                src="/image/about/head.jpg"
                alt="Yuyang"
                loading="lazy"
                decoding="async"
                className="h-28 w-28 object-cover sm:h-36 sm:w-36"
              />
            </div>

            <div className="min-w-0 flex-1">
              <h1
                className="mb-2 text-4xl font-bold uppercase leading-none sm:text-6xl"
                style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-pixel)' }}
              >
                YUYANG
              </h1>
              <p className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                {t.about.handle}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {t.about.facts.map((fact) => (
                  <span
                    key={fact}
                    className="border px-2.5 py-1 font-mono text-[11px]"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                      background: 'var(--bg-secondary)',
                    }}
                  >
                    {fact}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        {/* 本科期间奖项（轮播） */}
        <motion.section
          ref={carouselRef}
          {...fadeIn(0.05)}
          className="mb-14"
          onMouseEnter={() => setIsAutoPlaying(false)}
          onMouseLeave={() => setIsAutoPlaying(true)}
        >
          <SectionTitle title={t.about.awardsTitle} />
          <div
            className="relative overflow-hidden"
            style={{ background: 'var(--bg-secondary)', border: PIXEL_BORDER, boxShadow: PIXEL_SHADOW }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-2">
              {/* 证书图 */}
              <div
                className="relative aspect-[4/3] overflow-hidden border-b-2 lg:border-b-0 lg:border-r-2"
                style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-primary)' }}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentSlide}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="absolute inset-0 p-3"
                  >
                    <img
                      src={AWARD_IMAGES[currentSlide]}
                      alt={slides[currentSlide].title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* 文字 */}
              <div className="flex flex-col justify-center p-6 sm:p-8">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentSlide}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[10px] uppercase"
                        style={{
                          borderColor: AWARD_ACCENTS[currentSlide],
                          color: AWARD_ACCENTS[currentSlide],
                        }}
                      >
                        <Award className="h-3 w-3" />
                        {slides[currentSlide].year}
                      </span>
                      <span
                        className="inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[10px] uppercase"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-primary)' }}
                      >
                        <Trophy className="h-3 w-3" />
                        {slides[currentSlide].subtitle}
                      </span>
                    </div>
                    <h3
                      className="mb-2 text-lg font-bold leading-7 sm:text-xl"
                      style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-pixel)' }}
                    >
                      {slides[currentSlide].title}
                    </h3>
                    <p className="text-sm leading-7" style={{ color: 'var(--text-muted)' }}>
                      {slides[currentSlide].description}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-8 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {slides.map((slide, index) => (
                      <button
                        key={slide.title}
                        onClick={() => goSlide(index)}
                        aria-label={`第 ${index + 1} 项`}
                        style={{
                          width: currentSlide === index ? 28 : 8,
                          height: 8,
                          // 移动端全局给 button 设了 44px 最小尺寸，这里要盖掉，否则圆点变方块
                          minWidth: 0,
                          minHeight: 0,
                          padding: 0,
                          border: 'none',
                          background: currentSlide === index ? 'var(--accent-primary)' : 'var(--border-subtle)',
                          transition: 'width 0.25s ease',
                        }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <CarouselArrow onClick={() => goSlide(currentSlide - 1)} label="上一项">
                      <ChevronLeft className="h-4 w-4" />
                    </CarouselArrow>
                    <CarouselArrow onClick={() => goSlide(currentSlide + 1)} label="下一项">
                      <ChevronRight className="h-4 w-4" />
                    </CarouselArrow>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* 本站技术栈 */}
        <motion.section {...fadeIn(0.1)} className="mb-14">
          <SectionTitle title={t.about.stackTitle} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StackCard title={t.about.frontendTitle} items={t.about.frontendItems} />
            <StackCard title={t.about.backendTitle} items={t.about.backendItems} />
          </div>
          <div className="mt-4">
            <StackCard title={t.about.infraTitle} items={t.about.infraItems} />
          </div>
        </motion.section>

        {/* 联系 */}
        <motion.section {...fadeIn(0.15)}>
          <SectionTitle title={t.about.contactTitle} />
          <div className="flex flex-wrap gap-3">
            <a
              href="https://github.com/IYeaSakura"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
              style={{
                background: 'var(--bg-secondary)',
                border: PIXEL_BORDER,
                color: 'var(--text-primary)',
                boxShadow: PIXEL_SHADOW,
              }}
            >
              <GithubIcon className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
              GitHub
            </a>
            <a
              href="mailto:Yae_SakuRain@outlook.com"
              className="inline-flex items-center gap-2 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
              style={{
                background: 'var(--bg-secondary)',
                border: PIXEL_BORDER,
                color: 'var(--text-primary)',
                boxShadow: PIXEL_SHADOW,
              }}
            >
              <Mail className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
              Email
            </a>
            <a
              href="https://wpa.qq.com/msgrd?v=3&uin=2059511844&site=qq&menu=yes"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
              style={{
                background: 'var(--bg-secondary)',
                border: PIXEL_BORDER,
                color: 'var(--text-primary)',
                boxShadow: PIXEL_SHADOW,
              }}
            >
              <QqIcon className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
              {t.about.qq}
            </a>
          </div>
        </motion.section>
      </div>

      {footerData && <Footer data={footerData} />}
    </div>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <h2
        className="text-lg font-bold uppercase tracking-wide"
        style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-pixel)' }}
      >
        {title}
      </h2>
      <span className="h-px flex-1" style={{ background: 'var(--border-subtle)', opacity: 0.5 }} />
    </div>
  );
}

function StackCard({ title, items }: { title: string; items: string[] }) {
  return (
    <div
      className="p-5"
      style={{ background: 'var(--bg-secondary)', border: PIXEL_BORDER, boxShadow: PIXEL_SHADOW }}
    >
      <h3
        className="mb-3 font-mono text-[11px] font-bold uppercase tracking-[0.2em]"
        style={{ color: 'var(--accent-primary)' }}
      >
        {title}
      </h3>
      <ul className="space-y-2">
        {items.map((item) => {
          const sep = item.indexOf(' · ');
          const name = sep > 0 ? item.slice(0, sep) : item;
          const note = sep > 0 ? item.slice(sep + 3) : '';
          return (
            <li key={item} className="leading-6">
              <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
                {name}
              </div>
              {note && (
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {note}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function QqIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
      <path
        d="M12 3.2c-3.2 0-5.4 2.3-5.4 5.4 0 .9.1 1.6.2 2.2-.5.6-1.6 1.9-1.6 3 0 .6.5.9.9.6.2-.1.5-.4.8-.8-.2.8-.3 1.8-.3 2.6 0 1.6.7 2.6 1.7 2.6.7 0 1.3-.6 1.7-1.4.5.5 1.2.8 2 .8s1.5-.3 2-.8c.4.8 1 1.4 1.7 1.4 1 0 1.7-1 1.7-2.6 0-.8-.1-1.8-.3-2.6.3.4.6.7.8.8.4.3.9 0 .9-.6 0-1.1-1.1-2.4-1.6-3 .1-.6.2-1.3.2-2.2 0-3.1-2.2-5.4-5.4-5.4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CarouselArrow({
  onClick,
  label,
  children,
}: {
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center border transition-transform hover:-translate-y-0.5"
      style={{
        borderColor: 'var(--border-subtle)',
        background: 'var(--bg-primary)',
        color: 'var(--text-secondary)',
        // 移动端全局按钮有 44px 最小尺寸，这里按设计收小
        minWidth: 0,
        minHeight: 0,
        padding: 0,
      }}
    >
      {children}
    </button>
  );
}
