'use client';

/**
 * /search —— 全站搜索页。
 *
 * 命令面板适合键盘党随手一查，但结果没法分享、也没法被收录，所以单独给一个
 * 带 `?q=` 的页面。数据优先走后端 `/api/search`（实时索引 + 高亮），
 * 接口不通时退回构建期生成的本地索引。
 */

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, Search } from 'lucide-react';

import { useTranslation } from '@/hooks';
import { fetchSearch } from '@/lib/api/search';
import { groupResultsByType, loadSearchIndex, searchIndex } from '@/lib/search';
import type { SearchDocumentType, SearchResult } from '@/lib/search';

const GROUP_ORDER: SearchDocumentType[] = ['post', 'note', 'doc', 'recipe', 'page'];

const LABELS_ZH: Record<SearchDocumentType, string> = {
  post: '博客',
  note: '日志',
  doc: '文档',
  friend: '友链',
  service: '服务',
  page: '页面',
  recipe: '菜谱',
};

const LABELS_EN: Record<SearchDocumentType, string> = {
  post: 'Blog',
  note: 'Dev Log',
  doc: 'Docs',
  friend: 'Friends',
  service: 'Services',
  page: 'Pages',
  recipe: 'Kitchen',
};

const HTML_ENTITIES: Record<string, string> = {
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
};

/** 后端片段先做过 HTML 转义，渲染成文本前要把实体还原，否则界面上会冒出 &quot;。 */
function decodeExcerpt(text: string): string {
  return text.replace(/&(quot|#39|#x27|amp|lt|gt);/g, (match) => HTML_ENTITIES[match] ?? match);
}

function renderExcerpt(excerpt: string) {
  const normalized = decodeExcerpt(excerpt.replace(/<mark>/g, '**').replace(/<\/mark>/g, '**'));
  return normalized.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <mark
        key={i}
        className="px-0.5 font-bold"
        style={{ background: 'var(--accent-primary)', color: 'var(--bg-primary)' }}
      >
        {part.slice(2, -2)}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

export default function SearchPage() {
  const { t, tReplace, locale } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const labels = locale === 'zh' ? LABELS_ZH : LABELS_EN;

  const initial = searchParams.get('q')?.trim() ?? '';
  const [query, setQuery] = useState(initial);
  const [submitted, setSubmitted] = useState(initial);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.title = `${t.searchPage.title} — SAKURAIN`;
  }, [t.searchPage.title]);

  useEffect(() => {
    const keyword = submitted.trim();
    if (!keyword) {
      setResults([]);
      setLoading(false);
      setFailed(false);
      return;
    }

    let alive = true;
    setLoading(true);
    setFailed(false);

    fetchSearch(keyword, 40)
      .then((items) => {
        if (!alive) return;
        setResults(items);
        setLoading(false);
      })
      .catch(() => {
        // 接口不可用时退回静态索引，至少保证离线也能搜
        loadSearchIndex()
          .then((index) => {
            if (!alive) return;
            setResults(searchIndex(index, keyword, { limit: 40 }));
            setLoading(false);
          })
          .catch(() => {
            if (!alive) return;
            setResults([]);
            setLoading(false);
            setFailed(true);
          });
      });

    return () => {
      alive = false;
    };
  }, [submitted]);

  const groups = useMemo(() => groupResultsByType(results), [results]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const keyword = query.trim();
    setSubmitted(keyword);
    if (keyword) router.replace(`/search?q=${encodeURIComponent(keyword)}`);
    else router.replace('/search');
  };

  const hasQuery = submitted.trim().length > 0;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-28 sm:px-6">
      <h1 className="mb-1.5 text-3xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
        {t.searchPage.title}
      </h1>
      <p className="mb-6 text-sm" style={{ color: 'var(--text-muted)' }}>
        {t.searchPage.description}
      </p>

      <form onSubmit={submit} className="flex gap-2" role="search">
        <label className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.searchPage.placeholder}
            autoComplete="off"
            aria-label={t.searchPage.placeholder}
            className="w-full rounded-lg border px-9 py-2.5 text-sm outline-none focus:border-[color:var(--accent-primary)]"
            style={{
              borderColor: 'var(--ff-line)',
              background: 'var(--bg-card)',
              color: 'var(--text-primary)',
            }}
          />
        </label>
        <button
          type="submit"
          className="rounded-lg px-4 py-2.5 text-sm font-medium"
          style={{ background: 'var(--accent-primary)', color: 'var(--accent-primary-ink, var(--bg-primary))' }}
        >
          {t.searchPage.submit}
        </button>
      </form>

      <div className="mt-6">
        {loading && (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {t.searchPage.loading}…
          </p>
        )}

        {!loading && !hasQuery && (
          <div className="rounded-lg border border-dashed p-8 text-center" style={{ borderColor: 'var(--ff-line)' }}>
            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.searchPage.empty}
            </p>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              {t.searchPage.emptyHint}
            </p>
          </div>
        )}

        {!loading && hasQuery && results.length === 0 && !failed && (
          <div className="rounded-lg border border-dashed p-8 text-center" style={{ borderColor: 'var(--ff-line)' }}>
            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.searchPage.noResults}
            </p>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              {t.searchPage.noResultsHint}
            </p>
          </div>
        )}

        {!loading && failed && (
          <div className="rounded-lg border p-6 text-center" style={{ borderColor: 'var(--ff-line)' }}>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {t.common.error}
            </p>
            <button
              type="button"
              onClick={() => setSubmitted((prev) => ` ${prev}`.trim())}
              className="mt-3 text-xs underline"
              style={{ color: 'var(--accent-primary)' }}
            >
              {t.searchPage.retry}
            </button>
          </div>
        )}

        {!loading && results.length > 0 && (
          <>
            <p className="mb-4 text-xs" style={{ color: 'var(--text-muted)' }}>
              {tReplace('searchPage.resultsFor', { q: submitted })}
              <span aria-hidden="true"> · </span>
              {tReplace('searchPage.count', { n: String(results.length) })}
            </p>
            {GROUP_ORDER.filter((type) => groups[type].length > 0).map((type) => (
              <section key={type} className="mb-7">
                <h2
                  className="mb-2 border-b pb-1.5 text-xs uppercase tracking-widest"
                  style={{ borderColor: 'var(--ff-line)', color: 'var(--text-muted)' }}
                >
                  {labels[type]}
                  <span className="ml-2 normal-case tracking-normal">{groups[type].length}</span>
                </h2>
                <ul>
                  {groups[type].map((result) => (
                    <li key={`${type}-${result.document.id}`} className="border-b py-3" style={{ borderColor: 'var(--ff-line)' }}>
                      <Link
                        href={result.document.href}
                        className="group flex items-start justify-between gap-3"
                      >
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {result.document.title}
                          </span>
                          {result.excerpt && (
                            <span className="mt-1 block text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                              {renderExcerpt(result.excerpt)}
                            </span>
                          )}
                        </span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          style={{ color: 'var(--text-muted)' }}
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </main>
  );
}
