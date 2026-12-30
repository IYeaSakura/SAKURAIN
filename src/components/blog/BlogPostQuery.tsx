'use client';

import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import BlogPostPage from './BlogPostPage';
import { PageLoader } from '@/components/ui/page-loader';
import { fetchArticle, fetchArticles } from '@/lib/api/articles';
import type { BlogPost } from './types';

export default function BlogPostQuery() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  // 旧的 /blog/<slug> 现在由边缘重写到本页，slug 只在路径里，不在查询串上
  const pathSlug =
    pathname && pathname.startsWith('/blog/') && !pathname.startsWith('/blog/read')
      ? decodeURIComponent(pathname.slice('/blog/'.length).replace(/\/+$/, ''))
      : '';
  const slug = searchParams.get('slug')?.trim() || pathSlug;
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
    if (!post) return;
    const next = `${post.title} — SAKURAIN`;
    // 静态外壳拿不到 slug，canonical 只能指向 /blog；这里按真实路径纠正，
    // 否则所有文章都会被搜索引擎合并到博客首页。
    const canonical = `${window.location.origin}/blog/${post.slug}`;
    // Next 的 metadata 管理器会在 hydration 之后把静态标题写回来，
    // 用 observer 盯着 <head>，被改回去就再改一次（值已是目标时不会再动，不会成环）。
    const apply = () => {
      if (document.title !== next) document.title = next;
      const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (link && link.href !== canonical) link.href = canonical;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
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
