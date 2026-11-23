"use client"

import { memo, useEffect, useState } from 'react';
import { Heart, FileText, MessageCircle, Zap } from 'lucide-react';
import { FloatingBubbles, TwinklingStars } from '@/components/effects';
import { useNavigation, useTranslation } from '@/hooks';
import { API_BASE, APP_VERSION } from '@/config/version';
import type { SiteData } from '@/types';

interface FooterProps {
  data: SiteData['footer'];
}

export const Footer = memo(function Footer({ data: _data }: FooterProps) {
  const currentYear = new Date().getFullYear();
  const { navigateTo } = useNavigation();
  const { t } = useTranslation();

  // 后端版本号从 /api/health 拿：拉不到就只显示前端版本，不占位、不报错。
  const [apiVersion, setApiVersion] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE}/api/health`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (alive && data && typeof data.version === 'string') setApiVersion(data.version);
      })
      .catch(() => {
        /* 后端不在线时静默降级 */
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <footer
      className="relative overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-primary)',
      }}
    >
      {/* Top divider */}
      <div className="flex justify-center pt-8 pb-10">
        <div
          className="w-3/4 max-w-4xl h-px"
          style={{
            background: 'linear-gradient(90deg, transparent, var(--accent-primary), var(--accent-secondary), transparent)',
            opacity: 0.6,
          }}
        />
      </div>

      {/* Floating bubbles rising from the bottom */}
      <div className="absolute inset-0 pointer-events-none opacity-15">
        <FloatingBubbles count={8} colors={['var(--accent-primary)', 'var(--accent-secondary)']} />
      </div>

      {/* Twinkling stars */}
      <div className="absolute inset-0 pointer-events-none hidden lg:block">
        <TwinklingStars count={20} color="var(--accent-primary)" secondaryColor="var(--accent-secondary)" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto pb-12 px-4 sm:px-6 lg:px-8">
        {/* Centered stacked layout for footer content */}
        <div className="flex flex-col items-center gap-6">
          {/* Logo & Slogan */}
          <div className="flex flex-col items-center gap-2">
            <img
              src="/image/logo.webp"
              alt="SAKURAIN"
              className="w-10 h-10 object-contain"
              loading="lazy"
              decoding="async"
            />
            <span
              className="font-semibold"
              style={{
                fontSize: 'var(--text-xl)',
                color: 'var(--text-primary)',
                letterSpacing: '-0.02em',
                fontFamily: 'var(--apple-font-stack)',
              }}
            >
              SAKURAIN
            </span>
            {/* 版本号：前端 + 后端（后端走 /api/health） */}
            <span
              className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider"
              style={{ color: 'var(--text-muted)' }}
              title={`前端 ${APP_VERSION}${apiVersion ? ` · 后端 ${apiVersion}` : ''}`}
            >
              <span>v{APP_VERSION}</span>
              <span style={{ opacity: 0.5 }}>·</span>
              <span>{apiVersion ? `api v${apiVersion}` : 'api v—'}</span>
            </span>
          </div>

          {/* Navigation links */}
          <div className="flex items-center gap-6">
            <button
              onClick={() => navigateTo('/docs')}
              className="flex items-center gap-2 text-sm transition-colors hover:text-[var(--accent-primary)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <FileText className="w-4 h-4" />
              <span>{t.footer.docs}</span>
            </button>
            <button
              onClick={() => navigateTo('/dev-log')}
              className="flex items-center gap-2 text-sm transition-colors hover:text-[var(--accent-primary)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.footer.devLog}</span>
            </button>
            <button
              onClick={() => {
                navigateTo('/algo-viz');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 text-sm transition-colors hover:text-[var(--accent-primary)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <Zap className="w-4 h-4" />
              <span>{t.footer.algoViz}</span>
            </button>
          </div>

          {/* Divider */}
          <div
            className="w-16 h-px"
            style={{
              background: 'var(--border-subtle)',
              opacity: 0.4,
            }}
          />

          {/* Copyright and filing info */}
          <div className="flex flex-col items-center gap-2">
            {/* Copyright */}
            <p
              className="flex items-center gap-2 font-primary"
              style={{
                fontSize: 'var(--text-sm)',
                fontWeight: 500,
                color: 'var(--text-muted)',
              }}
            >
              © {currentYear} SAKURAIN
              <Heart className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              {t.footer.builtWith}
            </p>

            {/* Filing info */}
            <div
              className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-primary text-[10px] leading-none tracking-tight sm:text-xs"
              style={{
                color: 'var(--text-muted)',
              }}
            >
              <a
                href="https://beian.miit.gov.cn/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-0 items-center whitespace-nowrap leading-none hover:underline"
                style={{ transition: 'color 0.2s ease' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--accent-primary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-muted)';
                }}
              >
                皖ICP备2025073165号-1
              </a>
              <span className="hidden sm:inline">|</span>
              <a
                href="https://www.beian.gov.cn/portal/registerSystemInfo?recordcode=34130202000598"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-0 items-center gap-1 whitespace-nowrap leading-none hover:underline"
                style={{ transition: 'color 0.2s ease' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--accent-primary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-muted)';
                }}
              >
                <img
                  src="/image/ghs.png"
                  alt="备案图标"
                  loading="lazy"
                  decoding="async"
                  className="w-3 h-3"
                />
                皖公网安备34130202000598号
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
});
