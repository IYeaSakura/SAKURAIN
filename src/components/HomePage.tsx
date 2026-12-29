'use client';

/**
 * HomePage —— 编辑式个人主页。
 *
 * 结构只有三层：第一屏（短句 + 大肥鱼）、最近写的（一篇主推 + 两条列表）、
 * 此刻（时间、音乐、几个入口）。头像外只有两道光轨和一圈贴窗亮环，
 * 星点沿轨道缓慢绕行；不再渲染地图、定位或成片星空贴图。
 */

import { useEffect, useRef, useState } from 'react';
import type {
  AnimationEvent as ReactAnimationEvent,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Terminal } from 'lucide-react';

import { Footer } from '@/components/sections/Footer';
import { MusicWidget } from '@/components/home/MusicWidget';
import { OrbitField } from '@/components/home/OrbitField';
import { StarHarborRing } from '@/components/home/StarHarborRing';
import OrreryDial from '@/components/home/OrreryDial';
import { useStylePreset, useNavigation, useTranslation } from '@/hooks';
import type { SiteData } from '@/types';
import type { BlogPost } from '@/components/blog/types';
import { fetchArticles, getArticlePath } from '@/lib/api/articles';
import { fetchNotes } from '@/lib/api/notes';
import { fetchSiteData } from '@/lib/api/site';

/** 桌面端与移动端统一的旋转时长（与 globals.css 中的 ff-art-spin 保持一致）。 */
const SPIN_DURATION_MS = 800;

type PostsStatus = 'loading' | 'ready' | 'error';

function countNotesByMonth(
  notes: Array<{ yearMonth?: string }>,
  year: number
): number[] {
  const counts = Array<number>(12).fill(0);
  const prefix = `${year}-`;
  for (const note of notes) {
    if (!(note.yearMonth ?? '').startsWith(prefix)) continue;
    const match = /^\d{4}-(\d{2})$/.exec(note.yearMonth ?? '');
    if (!match) continue;
    const month = Number(match[1]);
    if (month >= 1 && month <= 12) counts[month - 1] += 1;
  }
  return counts;
}

function handleTiltMove(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const element = event.currentTarget;
  const rect = element.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  const max = Number(element.dataset.tiltMax ?? 4);
  element.style.setProperty('--tilt-x', `${(-y * max).toFixed(2)}deg`);
  element.style.setProperty('--tilt-y', `${(x * max).toFixed(2)}deg`);
  element.style.setProperty('--tilt-nx', x.toFixed(3));
  element.style.setProperty('--tilt-ny', y.toFixed(3));
}

function resetTilt(event: ReactPointerEvent<HTMLElement>) {
  event.currentTarget.style.setProperty('--tilt-x', '0deg');
  event.currentTarget.style.setProperty('--tilt-y', '0deg');
  event.currentTarget.style.setProperty('--tilt-nx', '0');
  event.currentTarget.style.setProperty('--tilt-ny', '0');
}

function formatArticleDate(value?: string): string {
  if (typeof value !== 'string' || !value) return '';
  const [year, month, day] = value.split('-');
  if (year && month && day) return `${year}.${month}.${day}`;
  return value;
}

function LocalNow() {
  const { locale } = useTranslation();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  if (!now) {
    return <p className="ff-now-time" aria-hidden="true">--:--</p>;
  }

  const time = now.toLocaleTimeString(locale === 'zh' ? 'zh-CN' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const date = now.toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en-US', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });

  return (
    <>
      <p className="ff-now-time">{time}</p>
      <p className="ff-now-date">{date}</p>
    </>
  );
}

interface HomePageProps {
  /** 构建期注入的首屏数据；没有时由客户端自行拉取。 */
  initialSiteData?: SiteData;
  initialPosts?: BlogPost[];
  initialNotesCount?: number;
}

export default function HomePage({
  initialSiteData,
  initialPosts,
  initialNotesCount,
}: HomePageProps = {}) {
  const currentYear = new Date().getFullYear();
  const [siteData, setSiteData] = useState<SiteData | null>(initialSiteData ?? null);
  const [notesCount, setNotesCount] = useState(initialNotesCount ?? 0);
  const [monthCounts, setMonthCounts] = useState<number[]>(() => Array<number>(12).fill(0));
  const [posts, setPosts] = useState<BlogPost[]>(initialPosts ?? []);
  const [postsStatus, setPostsStatus] = useState<PostsStatus>(
    initialPosts && initialPosts.length > 0 ? 'ready' : 'loading'
  );
  const [spinning, setSpinning] = useState(false);
  const spinTimer = useRef<number | null>(null);
  const { t, locale } = useTranslation();
  const { navigateTo } = useNavigation();
  const { preset, setPreset } = useStylePreset();

  useEffect(() => {
    fetchSiteData((fresh) => setSiteData(fresh))
      .then((data) => setSiteData(data))
      .catch((error) => console.error('Failed to load site data:', error));
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchNotes((fresh) => {
      if (!cancelled) {
        setNotesCount(fresh.notes.length);
        setMonthCounts(countNotesByMonth(fresh.notes, currentYear));
      }
    })
      .then((payload) => {
        if (!cancelled) {
          setNotesCount(payload.notes.length);
          setMonthCounts(countNotesByMonth(payload.notes, currentYear));
        }
      })
      .catch((error) => {
        console.error('Failed to load notes count:', error);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchArticles((fresh) => {
      if (!cancelled) {
        setPosts(fresh);
        setPostsStatus('ready');
      }
    })
      .then((items) => {
        if (cancelled) return;
        setPosts(items);
        setPostsStatus('ready');
      })
      .catch((error) => {
        console.error('Failed to load blog posts:', error);
        if (!cancelled) setPostsStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (spinTimer.current) window.clearTimeout(spinTimer.current);
    };
  }, []);

  const triggerSpin = () => {
    // 旋转中忽略一切再次触发，保证完整转完一圈不被重置或重播。
    if (spinTimer.current !== null) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    setSpinning(true);
    spinTimer.current = window.setTimeout(() => {
      setSpinning(false);
      spinTimer.current = null;
    }, SPIN_DURATION_MS + 40);
  };

  const handlePortholePointerEnter = (event: ReactPointerEvent<HTMLDivElement>) => {
    // 桌面端鼠标移入触发；触摸设备不走 pointerenter。
    if (event.pointerType !== 'mouse') return;
    triggerSpin();
  };

  const handlePortholePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    // 触摸/手写笔点击触发；与桌面端共用同一转速。
    if (event.pointerType === 'mouse') return;
    triggerSpin();
  };

  const handleSpinAnimationEnd = (event: ReactAnimationEvent<HTMLDivElement>) => {
    // 圆窗内还有气泡等子动画，只认头像旋转本身。
    if (event.animationName !== 'ff-art-spin') return;
    if (spinTimer.current !== null) {
      window.clearTimeout(spinTimer.current);
      spinTimer.current = null;
    }
    setSpinning(false);
  };

  const handlePortholeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    triggerSpin();
  };

  const zh = locale === 'zh';
  const copy = {
    kicker: zh ? 'SAKURAIN · 个人主页' : 'SAKURAIN · PERSONAL SITE',
    titleA: zh ? '在代码与算法之间，' : 'Code, algorithms,',
    titleB: zh ? '记一点生活。' : 'and a little life.',
    lead: zh
      ? '算法博弈论、量化系统、Web 工程，还有一些没用的好玩东西。'
      : 'Algorithmic theory of strategic interaction, quant systems and web engineering — plus a few useless, delightful things.',
    reading: zh ? '阅读博客' : 'Read the blog',
    moments: zh ? '看看动态' : 'Moments',
    terminal: zh ? '终端模式' : 'Terminal',
    articles: zh ? '最近写的' : 'Recent writing',
    allArticles: zh ? '全部文章' : 'All writing',
    loadingArticles: zh ? '正在加载文章…' : 'Loading articles…',
    articlesError: zh ? '文章暂时没加载出来，稍后再来看看。' : 'Articles could not be loaded right now.',
    featured: zh ? '精选' : 'Featured',
    readArticle: zh ? '阅读文章' : 'Read article',
    now: zh ? '此刻' : 'Now',
    devLog: zh ? '开发日志' : 'Dev log',
    docs: zh ? '技术文档' : 'Docs',
    music: zh ? '音乐' : 'Music',
    about: zh ? '关于我' : 'About',
  };

  const featured = posts.find((post) => post.featured) ?? posts[0];
  const morePosts = featured
    ? posts.filter((post) => post.slug !== featured.slug).slice(0, 2)
    : [];

  return (
    <div className="relative min-h-screen flex flex-col">
      <main className="ff-home">
        <section className="ff-hero" aria-labelledby="home-hero-title">
          <div className="ff-hero-copy">
            <p className="ff-hero-kicker">{copy.kicker}</p>
            <h1 id="home-hero-title" className="ff-hero-title">
              {copy.titleA}
              <br />
              <em>{copy.titleB}</em>
            </h1>
            <p className="ff-hero-lead">{copy.lead}</p>
            <div className="ff-hero-actions">
              <button type="button" className="ff-button ff-button-primary" onClick={() => navigateTo('/blog')}>
                {copy.reading}
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button type="button" className="ff-button" onClick={() => navigateTo('/moments')}>
                {copy.moments}
              </button>
              <button type="button" className="ff-text-link" onClick={() => setPreset('terminal')}>
                <Terminal className="w-3.5 h-3.5" />
                {copy.terminal}
              </button>
            </div>
          </div>

          <figure
            className={`ff-art-figure${spinning ? ' is-spinning' : ''}`}
            data-tilt-max="4.5"
            onPointerMove={handleTiltMove}
            onPointerLeave={resetTilt}
          >
            <span className="ff-art-stars ff-art-stars-a" aria-hidden="true" />
            <span className="ff-art-stars ff-art-stars-b" aria-hidden="true" />
            <span className="ff-art-orbit ff-art-orbit-a" aria-hidden="true" />
            <span className="ff-art-orbit ff-art-orbit-b" aria-hidden="true" />
            <OrbitField />
            <span className="ff-art-spark ff-art-spark-a" aria-hidden="true" />
            <span className="ff-art-spark ff-art-spark-b" aria-hidden="true" />
            {preset.id === 'orrery' && <OrreryDial counts={monthCounts} />}
            <div className="ff-art-tilt">
              <div
                className="ff-art-porthole"
                role="button"
                tabIndex={0}
                aria-label={zh ? '旋转大肥鱼头像' : 'Spin the whale girl avatar'}
                onPointerEnter={handlePortholePointerEnter}
                onPointerUp={handlePortholePointerUp}
                onKeyDown={handlePortholeKeyDown}
              >
                <div className="ff-art-window" onAnimationEnd={handleSpinAnimationEnd}>
                  <span className="ff-art-bubble ff-art-bubble-a" aria-hidden="true" />
                  <span className="ff-art-bubble ff-art-bubble-b" aria-hidden="true" />
                  <span className="ff-art-bubble ff-art-bubble-c" aria-hidden="true" />
                  <img
                    src="/image/whale-girl-05902477.webp"
                    alt="蓝发鲸尾、端着白米饭的二次元鲸鱼娘"
                    width={640}
                    height={640}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                  />
                </div>
              </div>
              <span className="ff-art-lens" aria-hidden="true" />
            </div>
            {preset.id === 'star-harbor' && <StarHarborRing />}
          </figure>
        </section>

        <div className="ff-home-grid">
          <section
            className="ff-articles ff-component ff-component-main ff-tilt-surface"
            data-tilt-max="1.2"
            onPointerMove={handleTiltMove}
            onPointerLeave={resetTilt}
            aria-labelledby="home-articles-title"
          >
            {preset.id === 'orrery' && (
              <>
                <span className="obs-corner obs-corner-tl" aria-hidden="true" />
                <span className="obs-corner obs-corner-tr" aria-hidden="true" />
                <span className="obs-corner obs-corner-br" aria-hidden="true" />
                <span className="obs-corner obs-corner-bl" aria-hidden="true" />
              </>
            )}
            <header className="ff-section-head ff-component-head">
              <h2 id="home-articles-title">{copy.articles}</h2>
              <Link className="ff-section-link" href="/blog">
                {copy.allArticles}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </header>

            {postsStatus === 'loading' && <p className="ff-articles-empty">{copy.loadingArticles}</p>}
            {postsStatus === 'error' && <p className="ff-articles-empty">{copy.articlesError}</p>}
            {postsStatus === 'ready' && !featured && (
              <p className="ff-articles-empty">{t.home.noPosts}</p>
            )}

            {featured && (
              <div className="ff-article-list">
                <Link className="ff-feature" href={getArticlePath(featured.slug)}>
                  <div className="ff-feature-meta">
                    {featured.featured && <span className="ff-featured">{copy.featured}</span>}
                    <time dateTime={featured.date}>{formatArticleDate(featured.date)}</time>
                    {featured.readingTime && <span>{featured.readingTime}</span>}
                    {(featured.tags ?? []).slice(0, 2).map((tag) => (
                      <span key={tag}>/ {tag}</span>
                    ))}
                  </div>
                  <h3>{featured.title}</h3>
                  {featured.description && <p>{featured.description}</p>}
                  <span className="ff-read">
                    {copy.readArticle}
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </Link>

                {morePosts.length > 0 && (
                  <div className="ff-article-rows">
                    {morePosts.map((post) => (
                      <Link className="ff-article-row" key={post.slug} href={getArticlePath(post.slug)}>
                        <div>
                          <time dateTime={post.date}>{formatArticleDate(post.date)}</time>
                          <h4>{post.title}</h4>
                        </div>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          <aside
            className="ff-now ff-component ff-component-side ff-tilt-surface"
            data-tilt-max="1.4"
            onPointerMove={handleTiltMove}
            onPointerLeave={resetTilt}
            aria-labelledby="home-now-title"
          >
            <div className="ff-now-head">
              <h2 id="home-now-title">{copy.now}</h2>
              <span className="ff-now-status" title={zh ? '实时更新' : 'Live'} aria-hidden="true" />
            </div>
            <LocalNow />
            <div className="ff-now-divider" />
            <MusicWidget />
            <div className="ff-now-divider" />
            <ul className="ff-now-links">
              <li>
                <Link href="/dev-log">
                  <span>{copy.devLog}</span>
                  <span>{notesCount}</span>
                </Link>
              </li>
              <li>
                <Link href="/docs">
                  <span>{copy.docs}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </li>
              <li>
                <Link href="/music">
                  <span>{copy.music}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </li>
              <li>
                <Link href="/about">
                  <span>{copy.about}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </li>
            </ul>
          </aside>
        </div>
      </main>

      {siteData && <Footer data={siteData.footer} />}
    </div>
  );
}
