'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import BlogPostPage from './BlogPostPage';
import { PageLoader } from '@/components/ui/page-loader';
import { fetchArticle, fetchArticles } from '@/lib/api/articles';
import type { BlogPost } from './types';

export default function BlogPostQuery() {
  const searchParams = useSearchParams();
  const slug = searchParams.get('slug')?.trim() ?? '';
  const [post, setPost] = useState<BlogPost | null>(null);
  const [allPosts, setAllPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    if (!slug) {
      setPost(null);
      setAllPosts([]);
      setLoading(false);
      return;
    }

    Promise.all([
      fetchArticle(slug),
      fetchArticles().catch(() => [] as BlogPost[]),
    ])
      .then(([article, list]) => {
        if (cancelled) return;
        setPost(article);
        setAllPosts(list);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setPost(null);
        setError(err instanceof Error ? err.message : '文章加载失败');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (post) document.title = `${post.title} — SAKURAIN`;
  }, [post]);

  if (loading) return <PageLoader />;

  if (!post) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="brutal-card max-w-md w-full p-6 text-center" style={{ background: 'var(--bg-secondary)' }}>
          <h1 className="text-2xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
            文章不存在
          </h1>
          <p className="text-sm mb-5" style={{ color: 'var(--text-secondary)' }}>
            {error ?? (slug ? '这篇文章可能已被删除或隐藏。' : '缺少文章参数。')}
          </p>
          <Link
            href="/blog"
            className="inline-flex px-4 py-2 text-xs font-bold uppercase tracking-wider"
            style={{ background: 'var(--accent-primary)', color: 'var(--bg-primary)' }}
          >
            返回文章列表
          </Link>
        </div>
      </main>
    );
  }

  return <BlogPostPage post={post} allPosts={allPosts} />;
}
