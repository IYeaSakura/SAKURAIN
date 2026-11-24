'use client';

/**
 * RecipePage —— 单篇菜谱。
 *
 * 头部一张信息卡（标题/导语/日期/标签/步骤数），正文交给共享的
 * MarkdownRenderer 渲染，表格、代码块、图片能力与博客、文档保持一致。
 *
 * 宽屏（lg+）用两栏：左侧正文，右侧吸附式侧栏放「本页目录 / 菜谱信息 /
 * 打印·回到顶部」，省得画面两边空着、按钮还跟音乐播放器打架。
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowUp, Calendar, Flame, ArrowRight, Printer, UtensilsCrossed, List } from 'lucide-react';
import { MarkdownRenderer } from '@/components/markdown/MarkdownRenderer';
import { generateHeadingId } from '@/components/docs/utils';
import { ImagePreviewProvider } from '@/contexts/ImagePreviewContext';
import { useAnimationEnabled, useTranslation } from '@/hooks';
import type { Recipe } from '@/lib/content/kitchen';

interface RecipePageProps {
  recipe: Recipe;
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}

interface TocItem {
  id: string;
  text: string;
  level: number;
}

export default function RecipePage({ recipe, prev, next }: RecipePageProps) {
  return (
    <ImagePreviewProvider>
      <RecipeContent recipe={recipe} prev={prev} next={next} />
    </ImagePreviewProvider>
  );
}

function RecipeContent({ recipe, prev, next }: RecipePageProps) {
  const router = useRouter();
  const animationEnabled = useAnimationEnabled();
  const { t } = useTranslation();
  const articleRef = useRef<HTMLElement | null>(null);

  // 阅读进度 + 浮动按钮：菜谱普遍比博客短，但灶台边一手油的时候，
  // 「回到顶部 / 打印」顺手能点到比滚回去有用。
  const [progress, setProgress] = useState(0);
  const [showActions, setShowActions] = useState(false);
  const [activeHeading, setActiveHeading] = useState('');

  // 从 Markdown 里扒二级/三级标题做目录（id 与渲染出来的锚点同一套规则）
  const toc = useMemo<TocItem[]>(() => {
    const items: TocItem[] = [];
    const lines = (recipe.content ?? '').split('\n');
    for (const line of lines) {
      const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
      if (!match) continue;
      const raw = match[2].trim();
      items.push({
        id: generateHeadingId(raw),
        text: raw.replace(/[*_`[\]]/g, ''),
        level: match[1].length,
      });
    }
    return items;
  }, [recipe.content]);

  useEffect(() => {
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
      setProgress(Math.min(1, Math.max(0, ratio)));
      setShowActions(window.scrollY > 400);

      // 侧栏目录高亮：取最后一个已经滚过顶部的标题
      if (!toc.length) return;
      const headings = articleRef.current?.querySelectorAll<HTMLElement>('[data-heading]');
      if (!headings?.length) return;
      let current = headings[0].id;
      headings.forEach((heading) => {
        if (heading.getBoundingClientRect().top <= 140) current = heading.id;
      });
      setActiveHeading((prev) => (prev === current ? prev : current));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [toc]);

  const go = (slug: string) => {
    router.push(`/kitchen/${slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const metaRow = 'flex items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-wider';

  return (
    <div className="min-h-screen">
      {/* 顶部阅读进度条 */}
      <div
        className="fixed left-0 right-0 top-0 z-40 h-[3px] print:hidden"
        style={{ background: 'transparent', pointerEvents: 'none' }}
        aria-hidden
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: '100%',
            background: 'var(--accent-primary)',
            transition: 'width 120ms linear',
          }}
        />
      </div>

      <main
        className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6 lg:px-8"
        style={{ paddingTop: 'calc(6rem + env(safe-area-inset-top, 0px))' }}
      >
        <button
          type="button"
          onClick={() => router.push('/kitchen')}
          className="mb-5 inline-flex items-center gap-2 border-2 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
          style={{
            background: 'var(--bg-secondary)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-muted)',
            boxShadow: '3px 3px 0 var(--border-subtle)',
          }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.kitchen.back}
        </button>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-8">
          <div className="min-w-0">
            <motion.header
              initial={animationEnabled ? { opacity: 0, y: 16 } : undefined}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mb-6 border-2 p-6 sm:p-8"
              style={{
                background: 'var(--bg-secondary)',
                borderColor: 'var(--border-subtle)',
                boxShadow: '6px 6px 0 var(--border-subtle)',
              }}
            >
              <div
                className="mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em]"
                style={{ color: 'var(--text-muted)' }}
              >
                <UtensilsCrossed className="h-3.5 w-3.5" />
                recipe
              </div>
              <h1
                className="mb-3 text-2xl font-bold leading-snug sm:text-3xl"
                style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-pixel)' }}
              >
                {recipe.title}
              </h1>
              {recipe.description && (
                <p className="mb-4 text-sm leading-6" style={{ color: 'var(--text-secondary)' }}>
                  {recipe.description}
                </p>
              )}
              <div
                className="flex flex-wrap items-center gap-4 font-mono text-[11px] uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {recipe.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5" />
                  {recipe.steps} {t.kitchen.stepsUnit}
                </span>
                {recipe.tags.map((tag) => (
                  <span
                    key={tag}
                    className="border px-1.5 py-0.5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </motion.header>

            <article
              ref={articleRef}
              className="border-2 p-5 sm:p-8"
              style={{
                background: 'var(--bg-primary)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <MarkdownRenderer content={recipe.content ?? ''} />
            </article>

            {(prev || next) && (
              <nav className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {prev ? (
                  <button
                    type="button"
                    onClick={() => go(prev.slug)}
                    className="border-2 p-4 text-left transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
                    style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}
                  >
                    <span
                      className="mb-1 block font-mono text-[10px] uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {t.kitchen.prev}
                    </span>
                    <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                      {prev.title}
                    </span>
                  </button>
                ) : (
                  <span />
                )}
                {next && (
                  <button
                    type="button"
                    onClick={() => go(next.slug)}
                    className="border-2 p-4 text-right transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 sm:col-start-2"
                    style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}
                  >
                    <span
                      className="mb-1 flex items-center justify-end gap-1 font-mono text-[10px] uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {t.kitchen.next}
                      <ArrowRight className="h-3 w-3" />
                    </span>
                    <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                      {next.title}
                    </span>
                  </button>
                )}
              </nav>
            )}
          </div>

          {/* 宽屏侧栏：目录 + 菜谱信息 + 操作 */}
          <aside className="hidden lg:block">
            <div className="lg:sticky lg:top-24 flex flex-col gap-4 print:hidden">
              {toc.length > 0 && (
                <div
                  className="border-2 p-4"
                  style={{
                    background: 'var(--bg-secondary)',
                    borderColor: 'var(--border-subtle)',
                    boxShadow: '4px 4px 0 var(--border-subtle)',
                  }}
                >
                  <div
                    className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <List className="h-3.5 w-3.5" />
                    {t.kitchen.toc}
                  </div>
                  <nav className="flex flex-col gap-1">
                    {toc.map((item) => {
                      const active = item.id === activeHeading;
                      return (
                        <button
                          key={`${item.id}-${item.text}`}
                          type="button"
                          onClick={() => jumpTo(item.id)}
                          className="border-l-2 py-1 text-left text-xs leading-5 transition-colors"
                          style={{
                            paddingLeft: item.level === 3 ? '1.1rem' : '0.6rem',
                            borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                            color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                            fontWeight: active ? 600 : 400,
                            background: 'transparent',
                          }}
                        >
                          {item.text}
                        </button>
                      );
                    })}
                  </nav>
                </div>
              )}

              <div
                className="border-2 p-4"
                style={{
                  background: 'var(--bg-secondary)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div
                  className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t.kitchen.info}
                </div>
                <div className="flex flex-col gap-2">
                  <div className={metaRow} style={{ color: 'var(--text-muted)' }}>
                    <span>{t.kitchen.stepsLabel}</span>
                    <span style={{ color: 'var(--text-primary)' }}>
                      {recipe.steps} {t.kitchen.stepsUnit}
                    </span>
                  </div>
                  <div className={metaRow} style={{ color: 'var(--text-muted)' }}>
                    <span>{t.kitchen.dateLabel}</span>
                    <span style={{ color: 'var(--text-primary)' }}>{recipe.date}</span>
                  </div>
                  {recipe.tags.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {recipe.tags.map((tag) => (
                        <span
                          key={tag}
                          className="border px-1.5 py-0.5 font-mono text-[10px]"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  aria-label={t.kitchen.print}
                  className="flex h-10 flex-1 items-center justify-center gap-2 border-2 font-mono text-[11px] uppercase tracking-wider transition-transform hover:-translate-y-0.5"
                  style={{
                    background: 'var(--bg-secondary)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                    boxShadow: '3px 3px 0 var(--border-subtle)',
                  }}
                >
                  <Printer className="h-3.5 w-3.5" />
                  {t.kitchen.print}
                </button>
                <button
                  type="button"
                  onClick={backToTop}
                  aria-label={t.kitchen.backToTop}
                  className="flex h-10 flex-1 items-center justify-center gap-2 border-2 font-mono text-[11px] uppercase tracking-wider transition-transform hover:-translate-y-0.5"
                  style={{
                    background: 'var(--accent-primary)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--bg-primary)',
                    boxShadow: '3px 3px 0 var(--border-subtle)',
                  }}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  {t.kitchen.backToTop}
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* 窄屏浮动操作：抬高一点，别被右下角音乐播放器压住 */}
        <AnimatePresence>
          {showActions && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.2 }}
              className="fixed right-4 z-40 flex flex-col gap-2 print:hidden sm:right-6 lg:hidden"
              style={{ bottom: 'calc(7rem + env(safe-area-inset-bottom, 0px))' }}
            >
              <button
                type="button"
                onClick={handlePrint}
                aria-label={t.kitchen.print}
                title={t.kitchen.print}
                className="flex h-11 w-11 items-center justify-center border-2"
                style={{
                  background: 'var(--bg-secondary)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                  boxShadow: '3px 3px 0 var(--border-subtle)',
                }}
              >
                <Printer className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={backToTop}
                aria-label={t.kitchen.backToTop}
                title={t.kitchen.backToTop}
                className="flex h-11 w-11 items-center justify-center border-2"
                style={{
                  background: 'var(--accent-primary)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--bg-primary)',
                  boxShadow: '3px 3px 0 var(--border-subtle)',
                }}
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
