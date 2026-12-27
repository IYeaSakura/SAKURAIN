'use client';

/**
 * HomePage —— asymmetric bento-style personal dashboard.
 *
 * The layout keeps the site's neo-brutalist + pixel character while
 * feeling like a dense, functional home screen. A wide main column holds
 * the map and long-form content widgets; a narrower sidebar stacks
 * utility widgets of varying heights for an intentionally uneven rhythm.
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Terminal, BookOpen, Camera } from 'lucide-react';

import { Footer } from '@/components/sections/Footer';
import { BlogListItem } from '@/components/blog/components/BlogListItem';
import { RecentDevLog } from '@/components/home/RecentDevLog';
import { MusicWidget } from '@/components/home/MusicWidget';
import { CalendarWidget } from '@/components/home/CalendarWidget';
import { AMapWidget } from '@/components/home/AMapWidget';
import { SearchWidget } from '@/components/home/SearchWidget';
import { DailyQuoteWidget } from '@/components/home/DailyQuoteWidget';
import { FriendsStatusWidget } from '@/components/home/FriendsStatusWidget';
import { LanguageStatsWidget } from '@/components/home/LanguageStatsWidget';
import {
  useStylePreset,
  useAnimationEnabled,
  useNavigation,
  useTranslation,
} from '@/hooks';
import type { SiteData } from '@/types';
import type { Note } from '@/lib/content/notes';
import type { BlogPost } from '@/components/blog/types';
import { PageLoader } from '@/components/ui/page-loader';
import { fetchArticles } from '@/lib/api/articles';

interface HomePageProps {
  notes: Note[];
}

const RECENT_POSTS_COUNT = 3;

function QuickLinksStrip() {
  const { t } = useTranslation();
  const animationEnabled = useAnimationEnabled();
  const { navigateTo } = useNavigation();
  const { setPreset } = useStylePreset();

  const links = [
    { icon: BookOpen, label: t.home.readBlog, href: '/blog', primary: true },
    { icon: Camera, label: t.home.viewMoments, href: '/moments' },
    { icon: Terminal, label: t.home.terminalMode, action: () => setPreset('terminal') },
  ];

  return (
    <motion.div
      initial={animationEnabled ? { opacity: 0, y: 16 } : undefined}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.18 }}
      className="ff-hero-actions"
    >
      {links.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.label}
            onClick={() => {
              if (item.action) item.action();
              else if (item.href) navigateTo(item.href);
            }}
            className={item.primary ? 'ff-cta ff-cta-primary' : 'ff-cta'}
          >
            <Icon className="w-4 h-4" />
            {item.label}
          </button>
        );
      })}
    </motion.div>
  );
}

function RecentPostsWidget({ posts }: { posts: BlogPost[] }) {
  const { t } = useTranslation();
  const animationEnabled = useAnimationEnabled();
  const { navigateTo } = useNavigation();
  const recentPosts = posts.slice(0, RECENT_POSTS_COUNT);

  return (
    <motion.div
      initial={animationEnabled ? { opacity: 0, y: 16 } : undefined}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="brutal-card min-h-[320px] p-5 border-2 flex flex-col"
      style={{
        background: 'var(--bg-secondary)',
        borderColor: 'var(--border-subtle)',
        boxShadow: '4px 4px 0 var(--border-subtle)',
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
          <span className="text-xs font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            {t.home.recentPosts}
          </span>
        </div>
        <button
          onClick={() => navigateTo('/blog')}
          className="flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider transition-opacity hover:opacity-70"
          style={{ color: 'var(--accent-primary)' }}
        >
          {t.home.allPosts}
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="flex-1 space-y-3">
        {recentPosts.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
            {t.home.noPosts}
          </div>
        ) : (
          recentPosts.map((post, index) => (
            <BlogListItem key={post.slug} post={post} index={index} />
          ))
        )}
      </div>
    </motion.div>
  );
}

export default function HomePage({ notes }: HomePageProps) {
  const [siteData, setSiteData] = useState<SiteData | null>(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const { t } = useTranslation();
  const animationEnabled = useAnimationEnabled();

  useEffect(() => {
    fetch('/data/site-data.json')
      .then((res) => res.json())
      .then((data: SiteData) => {
        setSiteData(data);
        setDataLoaded(true);
      })
      .catch((error) => {
        console.error('Failed to load site data:', error);
        setDataLoaded(true);
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchArticles()
      .then((items) => {
        if (!cancelled) setPosts(items);
      })
      .catch((error) => {
        console.error('Failed to load blog posts:', error);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!dataLoaded) {
    return <PageLoader />;
  }

  return (
    <div className="relative min-h-screen flex flex-col">
      <main
        className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-24 sm:pt-28 lg:pt-24 pb-6 sm:pb-8"
      >
        {/* Hero / welcome */}
        <motion.section
          initial={animationEnabled ? { opacity: 0, y: 14 } : undefined}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="ff-hero"
        >
          <div className="ff-hero-copy">
            <span className="kicker ff-hero-kicker">SAKURAIN · PERSONAL LAB</span>
            <h1 className="ff-hero-title">
              Build small things.
              <br />
              <span className="ff-hero-gradient">Make them </span>
              <em>feel alive.</em>
            </h1>
            <p className="ff-hero-lead">{t.home.tagline}</p>
            <p className="ff-hero-note">
              {t.home.intro} · a quiet corner for code, notes &amp; experiments
            </p>
            <QuickLinksStrip />
          </div>

          <div className="ff-hero-art">
            <div className="ff-art-orbit ff-art-orbit-a" aria-hidden="true" />
            <div className="ff-art-orbit ff-art-orbit-b" aria-hidden="true" />
            <div className="ff-art-stage">
              <img
                src="/image/deepseek-fatfish.webp"
                alt="DeepSeek 大肥鱼：蓝发鲸尾的二次元鲸鱼娘，端着白米饭的网友二创形象"
                width={640}
                height={640}
                loading="eager"
                decoding="async"
              />
              <div className="ff-art-chip">
                <strong>DeepSeek 大肥鱼</strong>
                <small>fan-made · deep-sea edition</small>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Asymmetric dashboard */}
        <section className="flex flex-col lg:flex-row gap-4 lg:gap-5">
          {/* Main column — wide, content-heavy */}
          <div className="flex-1 flex flex-col gap-4 lg:gap-5 min-w-0">
            <div className="min-h-[380px] sm:min-h-[460px]">
              <AMapWidget />
            </div>
            <RecentPostsWidget posts={posts} />
            <RecentDevLog notes={notes} maxItems={3} />
          </div>

          {/* Sidebar — narrow, utility widgets */}
          <div className="w-full lg:w-[360px] flex flex-col gap-4 lg:gap-5 shrink-0">
            <div className="min-h-[180px]">
              <MusicWidget />
            </div>

            <div className="min-h-[160px]">
              <CalendarWidget />
            </div>

            <div className="min-h-[120px]">
              <SearchWidget />
            </div>

            <div className="min-h-[140px]">
              <DailyQuoteWidget />
            </div>

            <div className="min-h-[120px]">
              <FriendsStatusWidget />
            </div>

            <div className="min-h-[240px]">
              <LanguageStatsWidget />
            </div>
          </div>
        </section>
      </main>

      {siteData && <Footer data={siteData.footer} />}
    </div>
  );
}
