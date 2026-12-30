'use client';

/**
 * AboutPage —— 简洁的个人档案页。
 * 开头是身份，接着是技术栈、赛事经历和联系方式；不再用像素卡片和轮播堆信息。
 */

import { useEffect, useRef, useState } from 'react';
import { fetchSiteData } from '@/lib/api/site';
import {
  X as CloseIcon,
  ChevronLeft,
  Mail,
} from 'lucide-react';
import { useDocumentTitle, useNavigation, useTheme, useTranslation } from '@/hooks';
import { SITE_META } from '@/config/site-meta';
import { Footer } from '@/components/sections/Footer';
import { GithubIcon } from '@/components/ui/GithubIcon';
import type { SiteData } from '@/types';

const techGroups = [
  {
    category: 'Frontend',
    items: ['TypeScript', 'React', 'Next.js', 'Vue 3', 'Tailwind CSS', 'Framer Motion', 'Three.js / WebGL'],
  },
  {
    category: 'Backend',
    items: ['Python', 'FastAPI', 'Node.js', 'Go / Gin', 'Java / Spring Boot', 'C / C++'],
  },
  {
    category: 'AI / Data',
    items: ['PyTorch', 'OpenCV', 'NumPy / Pandas', 'YOLO / Transformer'],
  },
  {
    category: 'Database',
    items: ['MySQL', 'Oracle', 'MongoDB', 'Redis', 'ClickHouse', 'Elasticsearch'],
  },
  {
    category: 'DevOps',
    items: ['Docker', 'Kubernetes', 'GitHub Actions', 'Nginx', 'Grafana', 'Prometheus'],
  },
  {
    category: 'System',
    items: ['Linux / Shell'],
  },
  {
    category: 'Cloud',
    items: ['EdgeOne', 'Cloudflare'],
  },
];

interface AchievementSlide {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  year: string;
  image: string;
  /** 图片固有尺寸，写进 width/height 避免加载时布局跳动 */
  width: number;
  height: number;
}

function getAchievementSlides(t: ReturnType<typeof useTranslation>['t']): AchievementSlide[] {
  return [
    {
      id: 1,
      title: t.about.achievements.gameTheory2024.title,
      subtitle: t.about.achievements.gameTheory2024.subtitle,
      description: t.about.achievements.gameTheory2024.description,
      year: '2024',
      image: '/image/about/by2024.webp',
      width: 900,
      height: 675,
    },
    {
      id: 2,
      title: t.about.achievements.gameTheory2025.title,
      subtitle: t.about.achievements.gameTheory2025.subtitle,
      description: t.about.achievements.gameTheory2025.description,
      year: '2025',
      image: '/image/about/by2025.webp',
      width: 900,
      height: 637,
    },
    {
      id: 3,
      title: t.about.achievements.challengeCup2024.title,
      subtitle: t.about.achievements.challengeCup2024.subtitle,
      description: t.about.achievements.challengeCup2024.description,
      year: '2024',
      image: '/image/about/tzb.webp',
      width: 1004,
      height: 740,
    },
  ];
}

function HonorImage({ slide }: { slide: AchievementSlide }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="ff-honor-fallback">
        <span>{slide.subtitle}</span>
      </div>
    );
  }

  return (
    <img
      src={slide.image}
      alt={`${slide.year} ${slide.title} ${slide.subtitle}`}
      width={slide.width}
      height={slide.height}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export default function AboutPage() {
  const [footerData, setFooterData] = useState<SiteData['footer'] | null>(null);
  const [qqOpen, setQqOpen] = useState(false);
  const qqCloseRef = useRef<HTMLButtonElement>(null);
  const qqTriggerRef = useRef<HTMLElement | null>(null);
  const { navigateTo } = useNavigation();
  const { t } = useTranslation();
  const { theme } = useTheme();
  useDocumentTitle(`${t.about.title} — SAKURAIN`);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    fetchSiteData((fresh) => setFooterData(fresh.footer))
      .then((data) => setFooterData(data.footer))
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!qqOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    qqCloseRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setQqOpen(false);
        return;
      }
      if (event.key === 'Tab') {
        event.preventDefault();
        qqCloseRef.current?.focus({ preventScroll: true });
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (qqTriggerRef.current?.isConnected) {
        qqTriggerRef.current.focus({ preventScroll: true });
      }
    };
  }, [qqOpen]);

  const openQq = () => {
    qqTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQqOpen(true);
  };

  const achievements = getAchievementSlides(t);
  const badges = [
    t.about.badges.gameTheoryChampion,
    t.about.badges.fullStack,
    t.about.badges.aiEngineering,
    t.about.badges.undergraduate,
  ];

  return (
    <div className="min-h-screen">
      <main className="ff-about">
        <button type="button" className="ff-back-link" onClick={() => navigateTo('/')}>
          <ChevronLeft className="w-4 h-4" />
          {t.about.backToHome}
        </button>

        <section className="ff-about-hero" aria-labelledby="about-name">
          <div>
            <p className="ff-about-eyebrow">{t.about.role}</p>
            <h1 id="about-name">Hosakii.Wayn</h1>
            <p className="ff-about-edu">{t.about.education}</p>
            <div className="ff-about-badges">
              {badges.map((badge) => (
                <span key={badge}>{badge}</span>
              ))}
            </div>
            <div className="ff-about-actions">
              <a href={SITE_META.github} target="_blank" rel="noopener noreferrer">
                <GithubIcon className="w-4 h-4" />
                GitHub
              </a>
              <a href={SITE_META.x} target="_blank" rel="noopener noreferrer">
                <XIcon className="w-4 h-4" />
                X.com
              </a>
              <a href={`mailto:${SITE_META.email}`}>
                <Mail className="w-4 h-4" />
                Email
              </a>
              <button type="button" onClick={openQq}>
                <QqIcon className="w-4 h-4" />
                {t.about.qq}
              </button>
            </div>
          </div>
        </section>

        <section className="ff-about-section" aria-labelledby="about-stack">
          <h2 id="about-stack">{t.about.techStack}</h2>
          <div className="ff-about-stack">
            {techGroups.map((group) => (
              <div className="ff-stack-row" key={group.category}>
                <h3>{group.category}</h3>
                <p>{group.items.join(' · ')}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="ff-about-section" aria-labelledby="about-honors">
          <h2 id="about-honors">{t.about.honors}</h2>
          <div className="ff-honors">
            {achievements.map((slide) => (
              <article className="ff-honor" key={slide.id}>
                <div className="ff-honor-media">
                  <HonorImage slide={slide} />
                </div>
                <div className="ff-honor-body">
                  <p className="ff-honor-year">{slide.year} · {slide.subtitle}</p>
                  <h3>{slide.title}</h3>
                  <p>{slide.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="ff-about-contact" aria-labelledby="about-contact">
          <div>
            <h2 id="about-contact">{t.about.contactTitle}</h2>
            <p>{t.about.contactDesc}</p>
          </div>
          <div className="ff-about-links">
            <a href={SITE_META.github} target="_blank" rel="noopener noreferrer">
              <GithubIcon className="w-4 h-4" />
              GitHub
            </a>
            <a href={SITE_META.x} target="_blank" rel="noopener noreferrer">
              <XIcon className="w-4 h-4" />
              X.com
            </a>
            <a href={`mailto:${SITE_META.email}`}>
              <Mail className="w-4 h-4" />
              Email
            </a>
            <button type="button" onClick={openQq}>
              <QqIcon className="w-4 h-4" />
              {t.about.qq}
            </button>
          </div>
        </section>
      </main>

      {footerData && <Footer data={footerData} />}

      {qqOpen && (
        <div
          className="ff-modal-backdrop ff-qq-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setQqOpen(false);
          }}
        >
          <div className="ff-qq-modal" role="dialog" aria-modal="true" aria-label={t.about.qqQrLabel}>
            <button
              ref={qqCloseRef}
              type="button"
              className="ff-qq-close"
              aria-label={t.about.qqQrClose}
              onClick={() => setQqOpen(false)}
            >
              <CloseIcon className="h-4 w-4" />
            </button>
            <img
              className="ff-qq-image"
              src={theme === 'light' ? '/image/about/qq-light.webp' : '/image/about/qq-dark.webp'}
              alt={t.about.qqQrLabel}
              width={900}
              height={1632}
              decoding="async"
              draggable={false}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function QqIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1024 1024" fill="currentColor" aria-hidden="true">
      <path d="M824.8 613.2c-16-51.4-34.4-94.6-62.7-165.3C766.5 262.2 689.3 112 511.5 112 331.5 112 256.2 265.2 261 447.9c-28.4 70.8-46.7 113.9-62.7 165.3-34 109.5-23 154.8-14.6 155.8 18 2.2 70.1-82.4 70.1-82.4 0 49 25.2 112.9 79.8 159-26.4 8.1-85.7 29.9-71.6 53.8 11.4 19.3 174.3 108.3 265.4 108.3 91.1 0 254-89 265.4-108.3 14.1-23.9-45.2-45.6-71.6-53.8 54.6-46.1 79.8-110.1 79.8-159 0 0 52.1 84.6 70.1 82.4 8.5-1.1 19.5-46.4-14.5-155.8z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.66l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}
