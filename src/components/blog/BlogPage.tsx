'use client';

/**
 * 文章列表页：编辑式归档。
 * 搜索、年份分组、列表/网格视图、统计弹窗都保留；不再使用像素图标与卡片堆叠。
 */

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BarChart3, LayoutGrid, List, Search, X } from 'lucide-react';
import { Footer } from '@/components/sections/Footer';
import { useTranslation } from '@/hooks';
import { getArticlePath } from '@/lib/api/articles';
import { BlogTagCloud } from '@/components/BlogTagCloud';
import { ReadoutStrip } from '@/components/ui/ReadoutStrip';
import type { SiteData } from '@/types';
import type { BlogPost, BlogTag } from './types';

interface BlogPageProps {
  posts: BlogPost[];
  tags: BlogTag[];
  description: string;
  footer: SiteData['footer'] | null;
}

type ViewMode = 'grid' | 'list';

const POSTS_PER_PAGE = 9;

function shortDate(value: string): string {
  return value ? value.replaceAll('-', '.') : '';
}

function postYear(value: string): string {
  const year = new Date(value).getFullYear();
  return Number.isNaN(year) ? '' : String(year);
}

export default function BlogPage({ posts, tags, description, footer }: BlogPageProps) {
  const { t, tReplace } = useTranslation();
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showStats, setShowStats] = useState(false);

  const searching = searchQuery.trim().length > 0;
  const featuredPost = useMemo(
    () => (searching ? null : posts.find((post) => post.featured) ?? null),
    [posts, searching],
  );

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return posts;
    return posts.filter(
      (post) =>
        post.title.toLowerCase().includes(query) ||
        post.description.toLowerCase().includes(query) ||
        post.tags.some((tag) => tag.toLowerCase().includes(query)),
    );
  }, [posts, searchQuery]);

  const archivePosts = useMemo(
    () => (searching ? filteredPosts : filteredPosts.filter((post) => post.slug !== featuredPost?.slug)),
    [filteredPosts, featuredPost, searching],
  );

  const totalPages = Math.max(1, Math.ceil(archivePosts.length / POSTS_PER_PAGE));
  const pagePosts = archivePosts.slice((currentPage - 1) * POSTS_PER_PAGE, currentPage * POSTS_PER_PAGE);

  const postsByYear = useMemo(() => {
    const grouped: Record<string, BlogPost[]> = {};
    pagePosts.forEach((post) => {
      const year = postYear(post.date);
      if (!grouped[year]) grouped[year] = [];
      grouped[year].push(post);
    });
    return grouped;
  }, [pagePosts]);

  const years = Object.keys(postsByYear).sort((a, b) => Number(b) - Number(a));
  const archiveMonths = new Set(posts.map((post) => post.date.slice(0, 7)).filter(Boolean));
  const totalTagRefs = tags.reduce((sum, tag) => sum + tag.count, 0);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderArticle = (post: BlogPost) =>
    viewMode === 'grid' ? (
      <Link key={post.slug} href={getArticlePath(post.slug)} className="ff-article-card">
        <time dateTime={post.date}>{shortDate(post.date)}</time>
        <h3>{post.title}</h3>
        {post.description && <p>{post.description}</p>}
        {post.tags.length > 0 && (
          <div className="ff-article-tags">
            {post.tags.slice(0, 3).map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        )}
      </Link>
    ) : (
      <Link key={post.slug} href={getArticlePath(post.slug)} className="ff-article-row">
        <div className="ff-article-main">
          <time dateTime={post.date}>
            {shortDate(post.date)}
            {post.readingTime ? ` · ${post.readingTime}` : ''}
          </time>
          <h4>{post.title}</h4>
          {post.description && <p>{post.description}</p>}
          {post.tags.length > 0 && (
            <div className="ff-article-tags">
              {post.tags.slice(0, 4).map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          )}
        </div>
        <ArrowRight className="h-4 w-4" />
      </Link>
    );

  return (
    <div className="min-h-screen">
      <main className="ff-index mx-auto max-w-6xl px-5 pb-16 pt-32 sm:px-6 lg:pt-36">
        <header className="ff-index-head">
          <p className="ff-hero-kicker">Writing</p>
          <h1>{t.blog.title}</h1>
          <p>{description}</p>
          <ReadoutStrip
            className="ff-index-readouts"
            ariaLabel={t.blog.stats.title}
            items={[
              { value: posts.length, label: t.blog.stats.postsCount.toLowerCase() },
              { value: tags.length, label: t.blog.stats.tagsCount.toLowerCase() },
            ]}
          />
        </header>

        <div className="ff-index-tools">
          <label className="ff-search-field">
            <Search aria-hidden />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t.blog.searchPlaceholder}
              aria-label={t.blog.searchPlaceholder}
            />
          </label>
          <div className="ff-index-actions">
            <button
              type="button"
              className="ff-icon-button"
              onClick={() => setShowStats(true)}
              aria-label={t.blog.stats.title}
              title={t.blog.stats.title}
            >
              <BarChart3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="ff-icon-button"
              data-active={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              aria-label="List view"
              title="List view"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="ff-icon-button"
              data-active={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              title="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>

        {featuredPost && currentPage === 1 && (
          <section className="ff-index-section">
            <div className="ff-section-head">
              <h2>{t.blog.stats.featured}</h2>
            </div>
            <Link href={getArticlePath(featuredPost.slug)} className="ff-feature">
              <div className="ff-feature-meta">
                <span className="ff-featured">{t.blog.stats.featured}</span>
                <time dateTime={featuredPost.date}>{shortDate(featuredPost.date)}</time>
                {featuredPost.readingTime && <span>{featuredPost.readingTime}</span>}
              </div>
              <h3>{featuredPost.title}</h3>
              {featuredPost.description && <p>{featuredPost.description}</p>}
              <span className="ff-read">
                {t.common.readMore}
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </section>
        )}

        {years.length > 0 ? (
          <section>
            <div className="ff-section-head">
              <h2>{t.blog.allPosts}</h2>
            </div>
            <div className="space-y-9">
              {years.map((year) => (
                <div key={year}>
                  <div className="ff-archive-year">
                    <strong>{year}</strong>
                    <span>{tReplace(t.blog.postCountShort, { count: postsByYear[year].length })}</span>
                  </div>
                  <div className={viewMode === 'grid' ? 'ff-article-grid' : 'ff-article-rows'}>
                    {postsByYear[year].map((post) => renderArticle(post))}
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <nav className="ff-pagination" aria-label="Pagination">
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  {t.blog.prevPage}
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => handlePageChange(page)}
                    aria-current={page === currentPage ? 'page' : undefined}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  {t.blog.nextPage}
                </button>
              </nav>
            )}
          </section>
        ) : (
          <p className="ff-articles-empty">{t.blog.noMatches}</p>
        )}
      </main>

      {footer && <Footer data={footer} />}

      {showStats && (
        <div className="ff-modal-backdrop" role="presentation" onClick={() => setShowStats(false)}>
          <section
            className="ff-modal"
            role="dialog"
            aria-modal="true"
            aria-label={t.blog.stats.pageTitle}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ff-modal-head">
              <h2>{t.blog.stats.pageTitle}</h2>
              <button
                type="button"
                className="ff-icon-button"
                onClick={() => setShowStats(false)}
                aria-label={t.common.close}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="ff-stat-row">
              {[
                { value: featuredPost ? 1 : 0, label: t.blog.stats.featured },
                { value: Math.max(0, posts.length - (featuredPost ? 1 : 0)), label: t.blog.stats.regular },
                { value: totalTagRefs, label: t.blog.stats.totalTagsLabel },
                { value: archiveMonths.size, label: t.blog.stats.archiveMonths },
              ].map((stat) => (
                <div key={stat.label}>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
            <div className="ff-section-head">
              <h2>{t.blog.stats.tagCloud}</h2>
            </div>
            <BlogTagCloud tags={tags} selectedTag={null} onSelectTag={() => {}} />
          </section>
        </div>
      )}
    </div>
  );
}
