'use client';

/**
 * AboutPage —— 个人信息 + 本科期间奖项 + 本站技术栈。
 *
 * 只放事实，不写铺陈式的自我介绍。
 */

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, ChevronLeft, Trophy, Award, Star } from 'lucide-react';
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

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    fetch('/data/site-data.json')
      .then((res) => res.json())
      .then((data: SiteData) => setFooterData(data.footer))
      .catch((err) => console.error('Failed to load footer data:', err));
  }, []);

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

        {/* 本科期间奖项 */}
        <motion.section {...fadeIn(0.05)} className="mb-14">
          <SectionTitle title={t.about.awardsTitle} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {t.about.awards.map((award, index) => {
              const Icon = AWARD_ICONS[index] ?? Award;
              return (
                <motion.div
                  key={award.title}
                  {...fadeIn(index * 0.05)}
                  className="flex flex-col overflow-hidden"
                  style={{ background: 'var(--bg-secondary)', border: PIXEL_BORDER, boxShadow: PIXEL_SHADOW }}
                >
                  <div
                    className="relative flex h-36 items-center justify-center overflow-hidden border-b-2 p-2"
                    style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-primary)' }}
                  >
                    <img
                      src={AWARD_IMAGES[index]}
                      alt={award.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono text-[10px] uppercase"
                        style={{ borderColor: AWARD_ACCENTS[index], color: AWARD_ACCENTS[index] }}
                      >
                        <Icon className="h-3 w-3" />
                        {award.year}
                      </span>
                      <span
                        className="font-mono text-[10px] uppercase tracking-wider"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        {award.subtitle}
                      </span>
                    </div>
                    <h3 className="mb-1 text-sm font-bold leading-6" style={{ color: 'var(--text-primary)' }}>
                      {award.title}
                    </h3>
                    <p className="text-xs leading-6" style={{ color: 'var(--text-muted)' }}>
                      {award.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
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
