'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import DocsPage from './DocsPage';
import { PageLoader } from '@/components/ui/page-loader';
import { fetchDocsContent, fetchDocsTree } from '@/lib/api/docs';
import { fetchSiteData } from '@/lib/api/site';
import { useDocumentTitle, useTranslation } from '@/hooks';
import type { DocsConfig } from './types';
import type { SiteData } from '@/types';

interface Selection {
  categoryId?: string;
  itemId?: string;
  chapterId?: string;
}

function parseSelection(pathname: string, search: URLSearchParams): Selection {
  const segments = pathname
    .split('/')
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));
  if (segments[0] === 'doc') {
    return {
      categoryId: search.get('category') ?? undefined,
      itemId: search.get('item') ?? undefined,
      chapterId: search.get('chapter') ?? undefined,
    };
  }
  if (segments[0] !== 'docs') return {};
  if (segments[1] === 'read') {
    return {
      categoryId: search.get('category') ?? undefined,
      itemId: search.get('item') ?? undefined,
      chapterId: search.get('chapter') ?? undefined,
    };
  }
  return {
    categoryId: segments[1],
    itemId: segments[2],
    chapterId: segments[3],
  };
}

interface DocsRuntimeProps {
  /** 构建期读到的文档目录，用于静态导出首屏；没有时由客户端自行拉取。 */
  initialTree?: DocsConfig;
  /** 构建期读到的站点数据。 */
  initialSiteData?: SiteData;
}

/**
 * Docs 运行时外壳：目录和正文都从后端接口读取。
 *
 * - `/docs` 与 `/docs/read?...` 直接访问；
 * - EdgeOne 把 `/docs/:category[/:item[/:chapter]]` 重写到 `/docs/read`，
 *   浏览器地址仍保持原来的文档路径，这里再从 pathname 还原层级。
 */
export default function DocsRuntime({ initialTree, initialSiteData }: DocsRuntimeProps = {}) {
  const pathname = usePathname() || '';
  // 这里刻意不用 useSearchParams()：它会让静态导出把整棵子树 bail 到客户端，
  // 导出的 HTML 只剩 Suspense fallback。查询参数在挂载后读一次就够了。
  const [searchKey, setSearchKey] = useState('');
  useEffect(() => {
    setSearchKey(window.location.search.replace(/^\?/, ''));
  }, []);
  const selection = useMemo(
    () => parseSelection(pathname, new URLSearchParams(searchKey)),
    [pathname, searchKey]
  );
  const { categoryId, itemId, chapterId } = selection;

  const { t, locale } = useTranslation();
  const [config, setConfig] = useState<DocsConfig | null>(initialTree ?? null);
  const [siteData, setSiteData] = useState<SiteData | null>(initialSiteData ?? null);
  const [treeLoading, setTreeLoading] = useState(initialTree === undefined);
  const [treeError, setTreeError] = useState(false);
  const [content, setContent] = useState<string | null>(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetchDocsTree((fresh) => {
        if (alive) setConfig(fresh);
      }),
      fetchSiteData((fresh) => {
        if (alive) setSiteData(fresh);
      }),
    ])
      .then(([tree, site]) => {
        if (!alive) return;
        setConfig(tree);
        setSiteData(site);
        setTreeLoading(false);
      })
      .catch((error) => {
        console.error('Failed to load docs:', error);
        if (!alive) return;
        setTreeError(true);
        setTreeLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!config) return;
    setNotFound(false);
    setContentError(false);

    if (!categoryId) {
      setContent(null);
      return;
    }

    const category = config.categories.find((entry) => entry.id === categoryId);
    if (!category) {
      setNotFound(true);
      setContent(null);
      return;
    }
    if (!itemId) {
      setContent(null);
      return;
    }

    const item = category.items.find((entry) => entry.id === itemId);
    if (!item) {
      setNotFound(true);
      setContent(null);
      return;
    }

    if (item.type === 'series') {
      if (!chapterId) {
        setContent(null);
        return;
      }
      if (!item.chapters.some((entry) => entry.id === chapterId)) {
        setNotFound(true);
        setContent(null);
        return;
      }
    } else if (chapterId) {
      setNotFound(true);
      setContent(null);
      return;
    }

    let alive = true;
    setContentLoading(true);
    setContent(null);
    fetchDocsContent(categoryId, itemId, chapterId)
      .then((markdown) => {
        if (!alive) return;
        setContent(markdown);
        setContentLoading(false);
      })
      .catch((error) => {
        console.error('Failed to load doc content:', error);
        if (!alive) return;
        setContentError(true);
        setContentLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [config, categoryId, itemId, chapterId]);

  // 后端只存一份中文标题，英文界面用 i18n 文案，避免中英混排
  const displayConfig = useMemo<DocsConfig | null>(() => {
    if (!config) return null;
    if (locale === 'zh') return config;
    return {
      ...config,
      title: config.titleEn || t.docs.title,
      description: config.descriptionEn || t.docs.description,
    };
  }, [config, locale, t.docs.title, t.docs.description]);

  const pageTitle = useMemo(() => {
    if (!config) return null;
    const rawTitle = displayConfig?.title ?? config.title;
    // 中文标题本身已经带了 SAKURAIN，不再拼一遍
    const base = rawTitle.includes('SAKURAIN') ? rawTitle : `${rawTitle} — SAKURAIN`;
    const category = categoryId
      ? config.categories.find((entry) => entry.id === categoryId)
      : null;
    const item =
      category && itemId ? category.items.find((entry) => entry.id === itemId) : null;
    if (!category) return base;
    if (!item) return `${category.name} — Documentation — SAKURAIN`;
    if (item.type === 'series' && chapterId) {
      const chapter = item.chapters.find((entry) => entry.id === chapterId);
      return chapter ? `${chapter.title} — ${item.title} — SAKURAIN` : base;
    }
    return `${item.title} — ${category.name} — SAKURAIN`;
  }, [config, displayConfig, categoryId, itemId, chapterId]);
  useDocumentTitle(pageTitle);

  if (treeLoading) {
    return <PageLoader variant="page" />;
  }

  if (treeError || !config) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div
          className="p-6 border-2 text-center"
          style={{
            background: 'var(--bg-secondary)',
            borderColor: 'var(--border-subtle)',
            boxShadow: '4px 4px 0 var(--border-subtle)',
          }}
        >
          <p className="text-sm font-mono mb-4" style={{ color: 'var(--text-secondary)' }}>
            Documentation could not be loaded.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 text-xs font-bold uppercase border-2"
            style={{
              background: 'var(--accent-primary)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--bg-primary)',
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div
          className="p-6 border-2 text-center"
          style={{
            background: 'var(--bg-secondary)',
            borderColor: 'var(--border-subtle)',
            boxShadow: '4px 4px 0 var(--border-subtle)',
          }}
        >
          <p className="text-sm font-mono mb-4" style={{ color: 'var(--text-secondary)' }}>
            Document not found.
          </p>
          <Link
            href="/docs"
            className="inline-block px-4 py-2 text-xs font-bold uppercase border-2"
            style={{
              background: 'var(--accent-primary)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--bg-primary)',
            }}
          >
            Back to docs
          </Link>
        </div>
      </div>
    );
  }

  if (contentError) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div
          className="p-6 border-2 text-center"
          style={{
            background: 'var(--bg-secondary)',
            borderColor: 'var(--border-subtle)',
            boxShadow: '4px 4px 0 var(--border-subtle)',
          }}
        >
          <p className="text-sm font-mono mb-4" style={{ color: 'var(--text-secondary)' }}>
            Document could not be loaded.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 text-xs font-bold uppercase border-2"
            style={{
              background: 'var(--accent-primary)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--bg-primary)',
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (contentLoading) {
    return <PageLoader variant="article" />;
  }

  return (
    <DocsPage
      config={displayConfig ?? config}
      siteData={siteData}
      categoryId={categoryId}
      itemId={itemId}
      chapterId={chapterId}
      content={content}
    />
  );
}
