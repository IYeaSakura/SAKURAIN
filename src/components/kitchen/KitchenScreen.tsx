'use client';

/**
 * 菜谱列表的运行时容器：列表和标签都从 sakurain-api 拉，
 * 后台改完菜谱刷新页面就能看到，不需要重新构建。
 */

import { useEffect, useState } from 'react';
import KitchenPage from '@/components/kitchen/KitchenPage';
import { fetchRecipes, type Recipe, type RecipeList } from '@/lib/api/kitchen';
import { fetchSiteData } from '@/lib/api/site';
import { InlineLoader } from '@/components/ui/page-loader';
import type { SiteData } from '@/types';
import { useDocumentTitle, useTranslation } from '@/hooks';

interface KitchenScreenProps {
  /** 构建期拉到的菜谱列表，用于静态导出首屏；没有时由客户端自行拉取。 */
  initialData?: RecipeList;
  /** 构建期读到的页脚信息。 */
  initialFooter?: SiteData['footer'] | null;
}

export function KitchenScreen({ initialData, initialFooter }: KitchenScreenProps = {}) {
  const [data, setData] = useState<RecipeList | null>(initialData ?? null);
  const [footer, setFooter] = useState<SiteData['footer'] | null>(initialFooter ?? null);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslation();
  useDocumentTitle(`${t.kitchen.title} — SAKURAIN`);

  useEffect(() => {
    let cancelled = false;
    fetchRecipes()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchSiteData((fresh) => {
      if (active) setFooter(fresh.footer);
    })
      .then((result) => {
        if (active) setFooter(result.footer);
      })
      .catch(console.error);
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="font-mono text-sm" style={{ color: 'var(--text-muted)' }}>
          {error}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 border-2 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
        >
          重新加载
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <InlineLoader label="加载菜谱…" />
      </div>
    );
  }

  const recipes: Recipe[] = data.items;
  return <KitchenPage recipes={recipes} tags={data.tags} footer={footer} />;
}
