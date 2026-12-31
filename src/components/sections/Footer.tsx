'use client';

import { memo, useEffect, useState } from 'react';
import { useNavigation, useTranslation } from '@/hooks';
import { SITE_META } from '@/config/site-meta';
import { API_BASE, APP_VERSION } from '@/config/version';
import type { SiteData } from '@/types';

interface FooterProps {
  data: SiteData['footer'];
}

export const Footer = memo(function Footer({ data: _data }: FooterProps) {
  const currentYear = new Date().getFullYear();
  const { navigateTo } = useNavigation();
  const { t, locale } = useTranslation();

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

  const slogan = locale === 'zh'
    ? '写代码，做算法，也记录一点生活。'
    : 'Code, algorithms, and a few notes on life.';

  return (
    <footer className="ff-footer">
      <div className="ff-footer-inner">
        <div className="ff-footer-brand">
          <button type="button" className="ff-footer-logo" onClick={() => navigateTo('/')}>
            <img src="/image/logo.webp" alt="" width={24} height={24} loading="lazy" decoding="async" />
            <span>SAKURAIN</span>
          </button>
          <p className="ff-footer-slogan">{slogan}</p>
          <p className="ff-footer-version">
            v{APP_VERSION} <span aria-hidden="true">·</span> api v{apiVersion ?? '—'}
          </p>
        </div>

        <div className="ff-footer-right">
          <nav className="ff-footer-nav" aria-label={locale === 'zh' ? '页脚导航' : 'Footer navigation'}>
            <button type="button" onClick={() => navigateTo('/docs')}>{t.footer.docs}</button>
            <button type="button" onClick={() => navigateTo('/search')}>{t.searchPage.title}</button>
            <button type="button" onClick={() => navigateTo('/dev-log')}>{t.footer.devLog}</button>
            <button type="button" onClick={() => navigateTo('/algo-viz')}>{t.footer.algoViz}</button>
            <button type="button" onClick={() => navigateTo('/friends')}>{t.nav.friends}</button>
          </nav>

          <div className="ff-footer-meta">
            <p>© {currentYear} SAKURAIN · {t.footer.builtWith}</p>
            <div className="ff-footer-filing">
              <a href={SITE_META.icpUrl} target="_blank" rel="noopener noreferrer">
                {SITE_META.icp}
              </a>
              <span aria-hidden="true">·</span>
              <a href={SITE_META.policeUrl} target="_blank" rel="noopener noreferrer">
                <img src="/image/ghs.png" alt="" width={12} height={12} loading="lazy" decoding="async" />
                {SITE_META.police}
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
});
