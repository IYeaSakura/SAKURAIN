'use client';

/**
 * 菜谱详情的运行时容器：按 URL 里的 slug 从 sakurain-api 拉正文。
 *
 * 主站是静态导出，所以统一走 /kitchen/recipe 这个壳页：
 * EdgeOne 把 /kitchen/<slug> 重写到这里，客户端再从 pathname 取 slug。
 */

import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import RecipePage from '@/components/kitchen/RecipePage';
import { fetchRecipe, fetchRecipes, type Recipe } from '@/lib/api/kitchen';
import { InlineLoader } from '@/components/ui/page-loader';

function resolveSlug(pathname: string | null, querySlug: string | null): string {
  if (querySlug) return querySlug;
  const parts = (pathname || '').split('/').filter(Boolean);
  const last = parts[parts.length - 1] || '';
  if (last === 'recipe') return '';
  return last.replace(/\.html$/, '');
}

export function RecipeScreen() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const slug = resolveSlug(pathname, searchParams.get('slug'));
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [nav, setNav] = useState<{ prev: { slug: string; title: string } | null; next: { slug: string; title: string } | null }>({ prev: null, next: null });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!slug) {
      setLoading(false);
      setError('没找到这篇菜谱');
      return;
    }
    setLoading(true);
    Promise.all([fetchRecipe(slug), fetchRecipes().catch(() => null)])
      .then(([detail, list]) => {
        if (cancelled) return;
        if (!detail) {
          setError('没找到这篇菜谱');
          return;
        }
        setRecipe(detail);
        if (list) {
          const index = list.items.findIndex((item) => item.slug === slug);
          const prev = index > 0 ? list.items[index - 1] : null;
          const next = index >= 0 && index < list.items.length - 1 ? list.items[index + 1] : null;
          setNav({
            prev: prev ? { slug: prev.slug, title: prev.title } : null,
            next: next ? { slug: next.slug, title: next.title } : null,
          });
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <InlineLoader label="加载菜谱…" />
      </div>
    );
  }

  if (error || !recipe) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="font-mono text-sm" style={{ color: 'var(--text-muted)' }}>
          {error || '没找到这篇菜谱'}
        </p>
        <a
          href="/kitchen"
          className="mt-4 inline-block border-2 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
        >
          返回菜谱
        </a>
      </div>
    );
  }

  return <RecipePage recipe={recipe} prev={nav.prev} next={nav.next} />;
}
