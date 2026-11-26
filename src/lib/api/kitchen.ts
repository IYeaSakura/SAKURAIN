/**
 * 菜谱接口客户端：菜谱内容已经从主站内容目录搬到 sakurain-api。
 */

import { API_BASE } from '@/config/version';

export interface Recipe {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  steps: number;
  status?: 'visible' | 'hidden';
  updatedAt?: string;
  /** 仅详情接口返回 */
  content?: string;
}

export interface RecipeList {
  items: Recipe[];
  tags: Array<{ name: string; count: number }>;
  total: number;
  updatedAt: string | null;
}

const REVALIDATE_SECONDS = 60;

export async function fetchRecipes(): Promise<RecipeList> {
  const res = await fetch(`${API_BASE}/api/kitchen/recipes`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`菜谱列表加载失败（HTTP ${res.status}）`);
  return res.json();
}

export async function fetchRecipe(slug: string): Promise<Recipe | null> {
  const res = await fetch(`${API_BASE}/api/kitchen/recipes/${encodeURIComponent(slug)}`, {
    cache: 'no-store',
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`菜谱加载失败（HTTP ${res.status}）`);
  return res.json();
}

/** 构建期用：给 sitemap，失败就返回空 */
export async function fetchRecipeEntries(): Promise<Array<{ slug: string; date: string }>> {
  try {
    const res = await fetch(`${API_BASE}/api/kitchen/recipes`, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as RecipeList;
    return (data.items || []).map((item) => ({ slug: item.slug, date: item.date || '' }));
  } catch {
    return [];
  }
}
