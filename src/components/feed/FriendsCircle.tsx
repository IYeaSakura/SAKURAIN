'use client';

/**
 * 朋友圈 —— 聚合友链站点的最新文章。
 *
 * 抓取由 sakurain-api 的定时任务完成并写进缓存，这里只按页取合并结果：
 * 第 N 页就是后端第 N 页，浏览器不再逐个请求源站，也不把全部条目拉下来排序。
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import { Footer } from '@/components/sections/Footer';
import { fetchFeedEntries } from '@/lib/api/feed';
import type { FeedEntriesPage, FeedEntry } from '@/lib/api/feed';
import { fetchSiteData } from '@/lib/api/site';
import { useTranslation } from '@/hooks';
import type { SiteData } from '@/types';

const PAGE_SIZE = 9;

const BORDER = '2px solid var(--border-subtle)';
const SHADOW = '4px 4px 0 var(--border-subtle)';

type Status = 'loading' | 'ready' | 'error';

const COPY = {
  zh: {
    title: '朋友圈',
    lead: '聚合友链站点的最新文章，内容由后端定时抓取。',
    empty: '还没有抓到任何条目',
    emptyHint: '订阅源抓取完成后这里会自动出现内容。',
    error: '加载失败',
    retry: '重试',
    prev: '上一页',
    next: '下一页',
    loading: '加载中…',
    stats: (total: number, sources: number) => `共 ${total} 条 · ${sources} 个站点`,
    updated: (time: string) => `更新于 ${time}`,
  },
  en: {
    title: 'Friends Circle',
    lead: 'The latest posts from friend sites, fetched by the backend on a schedule.',
    empty: 'Nothing collected yet',
    emptyHint: 'Entries appear here once the feeds have been fetched.',
    error: 'Failed to load',
    retry: 'Retry',
    prev: 'Previous',
    next: 'Next',
    loading: 'Loading…',
    stats: (total: number, sources: number) => `${total} entries · ${sources} sites`,
    updated: (time: string) => `Updated ${time}`,
  },
} as const;

function formatTime(value: string | number | undefined, locale: 'zh' | 'en'): string {
  if (!value) return '';
  const date = new Date(typeof value === 'number' ? value * 1000 : value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function initials(name: string): string {
  const clean = name.trim();
  if (!clean) return '·';
  return clean.slice(0, 2).toUpperCase();
}

function EntryCard({ entry, locale }: { entry: FeedEntry; locale: 'zh' | 'en' }) {
  return (
    <article
      className="flex flex-col gap-3 p-5"
      style={{ border: BORDER, boxShadow: SHADOW, background: 'var(--bg-secondary)' }}
    >
      <div className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-muted)' }}>
        {entry.sourceIcon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={entry.sourceIcon} alt="" className="h-4 w-4 rounded-sm object-cover" />
        ) : (
          <span
            className="flex h-4 w-4 items-center justify-center rounded-sm text-[9px] font-bold"
            style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}
          >
            {initials(entry.source)}
          </span>
        )}
        <span className="truncate">{entry.source}</span>
        {entry.pubDate ? <span className="ml-auto shrink-0">{formatTime(entry.pubDate, locale)}</span> : null}
      </div>

      <h2 className="text-base font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>
        <a href={entry.link} target="_blank" rel="noopener noreferrer" className="hover:underline">
          {entry.title}
        </a>
      </h2>

      {entry.description ? (
        <p className="line-clamp-3 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {entry.description}
        </p>
      ) : null}

      <a
        href={entry.link}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto text-[12px] font-semibold uppercase tracking-wide hover:underline"
        style={{ color: 'var(--accent-primary)' }}
      >
        {locale === 'zh' ? '阅读原文' : 'Read'}
      </a>
    </article>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: PAGE_SIZE }).map((_, index) => (
        <div
          key={index}
          className="flex h-56 animate-pulse flex-col gap-3 p-5"
          style={{ border: BORDER, background: 'var(--bg-secondary)' }}
        />
      ))}
    </div>
  );
}

export default function FriendsCircle() {
  const { locale } = useTranslation();
  const copy = COPY[locale] ?? COPY.en;

  const [page, setPage] = useState<FeedEntriesPage | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [currentPage, setCurrentPage] = useState(1);
  const [footerData, setFooterData] = useState<SiteData['footer'] | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(
    async (target: number) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setStatus('loading');
      try {
        const data = await fetchFeedEntries(target, PAGE_SIZE);
        if (controller.signal.aborted) return;
        setPage(data);
        setCurrentPage(data.page);
        setStatus('ready');
      } catch (error) {
        if (controller.signal.aborted || (error as Error).name === 'AbortError') return;
        setStatus('error');
      }
    },
    []
  );

  useEffect(() => {
    void load(1);
    fetchSiteData()
      .then((data) => setFooterData(data.footer))
      .catch(() => undefined);
    return () => abortRef.current?.abort();
  }, [load]);

  useEffect(() => {
    document.title = `${copy.title} — SAKURAIN`;
  }, [copy.title]);

  const goTo = (target: number) => {
    if (target < 1 || (page && target > page.totalPages)) return;
    void load(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const entries = page?.items ?? [];
  const totalPages = page?.totalPages ?? 1;

  return (
    <div className="ff-feed relative min-h-screen">
      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-32 sm:px-6 lg:pt-36">
        <header className="mb-10">
          <h1
            className="mb-4 font-mono text-4xl font-bold uppercase tracking-tight md:text-5xl lg:text-6xl"
            style={{ color: 'var(--text-primary)' }}
          >
            {copy.title}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed md:text-xl" style={{ color: 'var(--text-muted)' }}>
            {copy.lead}
          </p>
          {page ? (
            <p className="mt-3 font-mono text-sm" style={{ color: 'var(--text-muted)' }}>
              {copy.stats(page.total, page.sourceCount)}
              {page.updatedAt ? ` · ${copy.updated(formatTime(page.updatedAt / 1000, locale))}` : ''}
            </p>
          ) : null}
        </header>

        {status === 'error' ? (
          <div className="flex flex-col items-start gap-4" style={{ border: BORDER, padding: '2rem' }}>
            <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              {copy.error}
            </p>
            <button
              type="button"
              onClick={() => void load(currentPage)}
              className="px-4 py-2 font-mono text-sm font-bold uppercase"
              style={{ border: BORDER, boxShadow: SHADOW, color: 'var(--text-primary)' }}
            >
              {copy.retry}
            </button>
          </div>
        ) : null}

        {status === 'loading' ? <Skeleton /> : null}

        {status === 'ready' && entries.length === 0 ? (
          <div className="flex flex-col gap-2" style={{ border: BORDER, padding: '2rem' }}>
            <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              {copy.empty}
            </p>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {copy.emptyHint}
            </p>
          </div>
        ) : null}

        {status === 'ready' && entries.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {entries.map((entry) => (
              <EntryCard key={entry.link} entry={entry} locale={locale} />
            ))}
          </div>
        ) : null}

        {status === 'ready' && totalPages > 1 ? (
          <nav className="mt-10 flex flex-wrap items-center gap-3" aria-label="pagination">
            <button
              type="button"
              onClick={() => goTo(currentPage - 1)}
              disabled={currentPage <= 1}
              className="px-4 py-2 font-mono text-sm font-bold uppercase disabled:opacity-40"
              style={{ border: BORDER, boxShadow: SHADOW, color: 'var(--text-primary)' }}
            >
              {copy.prev}
            </button>
            <span className="font-mono text-sm" style={{ color: 'var(--text-muted)' }}>
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => goTo(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="px-4 py-2 font-mono text-sm font-bold uppercase disabled:opacity-40"
              style={{ border: BORDER, boxShadow: SHADOW, color: 'var(--text-primary)' }}
            >
              {copy.next}
            </button>
          </nav>
        ) : null}
      </main>

      {footerData ? <Footer data={footerData} /> : null}
    </div>
  );
}
