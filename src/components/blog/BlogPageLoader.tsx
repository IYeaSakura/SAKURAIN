'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import BlogPage from './BlogPage';
import { PageLoader } from '@/components/ui/page-loader';
import { buildBlogTags, fetchArticles } from '@/lib/api/articles';
import type { BlogPost } from './types';
import type { SiteData } from '@/types';

interface BlogPageLoaderProps {
  description: string;
  footer: SiteData['footer'] | null;
}

export default function BlogPageLoader({ description, footer }: BlogPageLoaderProps) {
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    fetchArticles()
      .then((data) => {
        if (!cancelled) setPosts(data);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : '文章加载失败');
      });
    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  if (posts === null) {
    if (error) {
      return (
        <main className="min-h-screen flex items-center justify-center px-4">
          <div className="brutal-card max-w-md w-full p-6 text-center" style={{ background: 'var(--bg-secondary)' }}>
            <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
              {error}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setPosts(null);
                  setRetryCount((value) => value + 1);
                }}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wider"
                style={{ background: 'var(--accent-primary)', color: 'var(--bg-primary)' }}
              >
                重试
              </button>
              <Link href="/" className="text-xs" style={{ color: 'var(--text-muted)' }}>
                回到首页
              </Link>
            </div>
          </div>
        </main>
      );
    }
    return <PageLoader />;
  }

  return (
    <BlogPage
      posts={posts}
      tags={buildBlogTags(posts)}
      description={description}
      footer={footer}
    />
  );
}
