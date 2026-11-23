'use client';

/**
 * AboutPage —— 介绍开发者本人 + 本站前后端技术栈。
 *
 * 之前那一版堆了项目数、代码行数、荣誉轮播和几十个并不都在用的技术标签，
 * 看着像开源项目主页。现在只留三块：我是谁、这个站用什么搭的、怎么联系。
 */

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, ChevronLeft } from 'lucide-react';
import { PIXEL_BORDER, PIXEL_SHADOW } from '@/utils/styles';
import { useAnimationEnabled, useNavigation, useTranslation } from '@/hooks';
import { Footer } from '@/components/sections/Footer';
import { GithubIcon } from '@/components/ui/GithubIcon';
import type { SiteData } from '@/types';

const CONTACT = [
  { href: 'https://github.com/IYeaSakura', label: 'GitHub', icon: GithubIcon },
  { href: 'mailto:Yae_SakuRain@outlook.com', label: 'Email', icon: Mail },
];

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
          transition: { duration: 0.4, delay },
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

        {/* 1. 我是谁 */}
        <motion.section {...fadeIn(0)} className="mb-14">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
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
              <div
                className="mb-3 inline-flex items-center gap-2 border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider"
                style={{ borderColor: 'var(--accent-primary)', color: 'var(--accent-primary)' }}
              >
                {t.about.role}
              </div>

              <h1
                className="mb-1 text-4xl font-bold uppercase leading-none sm:text-6xl"
                style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-pixel)' }}
              >
                YUYANG
              </h1>
              <p className="mb-5 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                {t.about.handle}
              </p>

              <div className="space-y-3 text-sm leading-7" style={{ color: 'var(--text-secondary)' }}>
                <p>{t.about.bio1}</p>
                <p>{t.about.bio2}</p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* 2. 本站技术栈 */}
        <motion.section {...fadeIn(0.05)} className="mb-14">
          <SectionTitle index="01" title={t.about.stackTitle} />
          <p className="mb-5 text-sm leading-7" style={{ color: 'var(--text-secondary)' }}>
            {t.about.stackNote}
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StackCard title={t.about.frontendTitle} items={t.about.frontendItems} />
            <StackCard title={t.about.backendTitle} items={t.about.backendItems} />
          </div>

          <div className="mt-4">
            <StackCard title={t.about.infraTitle} items={t.about.infraItems} />
          </div>

          <p className="mt-4 font-mono text-[11px] leading-6" style={{ color: 'var(--text-muted)' }}>
            {t.about.stackFlow}
          </p>
        </motion.section>

        {/* 3. 关于这个站 */}
        <motion.section {...fadeIn(0.1)} className="mb-14">
          <SectionTitle index="02" title={t.about.siteTitle} />
          <div
            className="space-y-3 p-5 text-sm leading-7 sm:p-6"
            style={{
              background: 'var(--bg-secondary)',
              border: PIXEL_BORDER,
              boxShadow: PIXEL_SHADOW,
              color: 'var(--text-secondary)',
            }}
          >
            <p>{t.about.siteNote1}</p>
            <p>{t.about.siteNote2}</p>
          </div>
        </motion.section>

        {/* 4. 联系 */}
        <motion.section {...fadeIn(0.15)}>
          <SectionTitle index="03" title={t.about.contactTitle} />
          <p className="mb-4 text-sm" style={{ color: 'var(--text-muted)' }}>
            {t.about.contactDesc}
          </p>
          <div className="flex flex-wrap gap-3">
            {CONTACT.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
                style={{
                  background: 'var(--bg-secondary)',
                  border: PIXEL_BORDER,
                  color: 'var(--text-primary)',
                  boxShadow: PIXEL_SHADOW,
                }}
              >
                <item.icon className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                {item.label}
              </a>
            ))}
            <a
              href="https://wpa.qq.com/msgrd?v=3&uin=2059511844&site=qq&menu=yes"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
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

function SectionTitle({ index, title }: { index: string; title: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="font-mono text-[10px] tracking-[0.3em]" style={{ color: 'var(--accent-primary)' }}>
        {index}
      </span>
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
              <div className="text-sm" style={{ color: 'var(--text-primary)' }}>{name}</div>
              {note && (
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{note}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** QQ 图标：lucide 里没有现成的，手画一个轮廓 */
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
