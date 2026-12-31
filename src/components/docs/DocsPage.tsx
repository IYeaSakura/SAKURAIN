'use client';

import { useMemo, memo } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Briefcase, Code, Search, Rocket, GraduationCap, Folder, ChevronRight, BookMarked, FileText, Layers } from 'lucide-react';
import type { LucideProps } from 'lucide-react';
import { Footer } from '@/components/sections/Footer';
import { ReadoutStrip } from '@/components/ui/ReadoutStrip';
import { useAnimationEnabled, useTranslation } from '@/hooks';
import { deploymentConfig } from '@/config/deployment-config';
import { DocListView } from './components/DocListView';
import { SeriesDetailView } from './components/SeriesDetailView';
import { ImagePreviewProvider } from '@/contexts/ImagePreviewContext';
import type { DocCategory, DocItem, DocSeries, Chapter, DocsConfig } from './types';
import type { SiteData } from '@/types';

// 阅读器只在真正打开文档/章节时加载。默认保留 SSR，静态导出中的正文不会丢失。
const DocDetailView = dynamic(() => import('./components/DocDetailView').then((m) => m.DocDetailView));
const ChapterReader = dynamic(() => import('./components/ChapterReader').then((m) => m.ChapterReader));

const iconMap: Record<string, React.ComponentType<LucideProps>> = {
  Rocket, Briefcase, Code, Search, BookOpen, GraduationCap
};

/**
 * Phase 2: the catalog tree and site data are injected by server-side SSG.
 * The four-level route params (categoryId/itemId/chapterId) are resolved by
 * the route adapter and passed as props. Chapter / single-document markdown
 * content is read by the server-side gray-matter pipeline and injected via
 * the `content` prop.
 */
interface DocsPageProps {
  config: DocsConfig;
  siteData: SiteData | null;
  categoryId?: string;
  itemId?: string;
  chapterId?: string;
  content?: string | null;
}

export default function DocsPage({
  config,
  siteData,
  categoryId,
  itemId,
  chapterId,
  content = null,
}: DocsPageProps) {
  const navigate = useRouter().push;

  // Derive the current selection from props (server already validated paths)
  const selectedCategory = useMemo<DocCategory | null>(
    () => (categoryId ? config.categories.find((c) => c.id === categoryId) ?? null : null),
    [config, categoryId],
  );
  const selectedItem = useMemo<DocItem | null>(
    () => (selectedCategory && itemId ? selectedCategory.items.find((i) => i.id === itemId) ?? null : null),
    [selectedCategory, itemId],
  );
  const selectedChapter = useMemo<Chapter | null>(
    () =>
      selectedItem?.type === 'series' && chapterId
        ? selectedItem.chapters.find((c) => c.id === chapterId) ?? null
        : null,
    [selectedItem, chapterId],
  );

  const allChapters = useMemo(() => {
    if (!config) return [];
    const chapters: Array<{ chapter: Chapter; series: DocSeries; category: DocCategory }> = [];
    config.categories.forEach((category: DocCategory) => {
      category.items.forEach((item: DocItem) => {
        if (item.type === 'series') {
          item.chapters.forEach((chapter: Chapter) => {
            chapters.push({ chapter, series: item, category });
          });
        }
      });
    });
    return chapters;
  }, [config]);

  const handleSelectCategory = (category: DocCategory) => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (deploymentConfig.useWindowLocation) {
      window.location.href = `/docs/read?category=${category.id}`;
    } else {
      navigate(`/docs/read?category=${category.id}`);
    }
  };

  const handleSelectItem = (category: DocCategory, item: DocItem) => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (deploymentConfig.useWindowLocation) {
      window.location.href = `/docs/read?category=${category.id}&item=${item.id}`;
    } else {
      navigate(`/docs/read?category=${category.id}&item=${item.id}`);
    }
  };

  const handleSelectChapter = (category: DocCategory, series: DocSeries, chapter: Chapter) => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (deploymentConfig.useWindowLocation) {
      window.location.href = `/docs/read?category=${category.id}&item=${series.id}&chapter=${chapter.id}`;
    } else {
      navigate(`/docs/read?category=${category.id}&item=${series.id}&chapter=${chapter.id}`);
    }
  };

  const handleBack = () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (selectedChapter && selectedItem?.type === 'series') {
      if (deploymentConfig.useWindowLocation) {
        window.location.href = `/docs/read?category=${selectedCategory?.id}&item=${selectedItem.id}`;
      } else {
        navigate(`/docs/read?category=${selectedCategory?.id}&item=${selectedItem.id}`);
      }
    } else if (selectedItem) {
      if (deploymentConfig.useWindowLocation) {
        window.location.href = `/docs/read?category=${selectedCategory?.id}`;
      } else {
        navigate(`/docs/read?category=${selectedCategory?.id}`);
      }
    } else {
      if (deploymentConfig.useWindowLocation) {
        window.location.href = '/docs';
      } else {
        navigate('/docs');
      }
    }
  };

  const handleBackToHome = () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (deploymentConfig.useWindowLocation) {
      window.location.href = '/docs';
    } else {
      navigate('/docs');
    }
  };

  return (
    <ImagePreviewProvider>
      <AnimatePresence mode="wait">
        {selectedChapter && selectedItem?.type === 'series' && selectedCategory ? (
          <motion.div key="chapter-reader" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="h-screen flex flex-col">
            <ChapterReader
              chapter={selectedChapter}
              series={selectedItem}
              category={selectedCategory}
              allChapters={allChapters}
              content={content ?? ''}
              onBack={handleBack}
              onSelectChapter={handleSelectChapter}
            />
          </motion.div>
        )
        : selectedItem?.type === 'series' && selectedCategory ? (
          <motion.div key="series-detail" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <SeriesDetailView
              series={selectedItem}
              category={selectedCategory}
              onBack={handleBack}
              onSelectChapter={handleSelectChapter}
            />
          </motion.div>
        )
        : selectedItem?.type === 'doc' && selectedCategory ? (
          <DocDetailView
            doc={selectedItem}
            category={selectedCategory}
            content={content ?? ''}
            onBack={handleBack}
          />
        )
        : selectedCategory ? (
          <motion.div key="category-list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <DocListView
              category={selectedCategory}
              onBack={handleBackToHome}
              onSelectItem={handleSelectItem}
              iconMap={iconMap}
            />
          </motion.div>
        )
        : (
          <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <DocHomeView
              config={config}
              onSelectCategory={handleSelectCategory}
              iconMap={iconMap}
              siteData={siteData}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </ImagePreviewProvider>
  );
}

// Docs home view component
interface DocHomeViewProps {
  config: DocsConfig;
  onSelectCategory: (category: DocCategory) => void;
  iconMap: Record<string, React.ComponentType<LucideProps>>;
  siteData?: SiteData | null;
}

function DocHomeView({ config, onSelectCategory, iconMap, siteData }: DocHomeViewProps) {
  const { t, tReplace } = useTranslation();

  const categoryCount = config.categories.length;
  const docCount = config.categories.reduce(
    (acc: number, category: DocCategory) =>
      acc + category.items.filter((item: DocItem) => item.type === 'doc').length,
    0,
  );
  const seriesCount = config.categories.reduce(
    (acc: number, category: DocCategory) =>
      acc + category.items.filter((item: DocItem) => item.type === 'series').length,
    0,
  );

  return (
    <div className="min-h-screen">
      <main className="ff-docs mx-auto w-full max-w-6xl px-5 pb-16 pt-32 sm:px-6 lg:pt-36">
        <header className="ff-doc-intro">
          <div>
            <p className="ff-hero-kicker">Documentation</p>
            <h1>{config.title}</h1>
            <p>{config.description}</p>
          </div>
          <ReadoutStrip
            className="ff-doc-readouts"
            items={[
              { value: categoryCount, label: t.docs.categoryLabel.toLowerCase() },
              { value: docCount, label: t.docs.docsLabel.toLowerCase() },
              { value: seriesCount, label: t.docs.seriesLabel.toLowerCase() },
            ]}
          />
        </header>

        <section>
          <div className="ff-section-head">
            <h2>{t.docs.exploreDocs}</h2>
            <span className="ff-index-meta" style={{ marginTop: 0 }}>
              {t.docs.docCategories}
            </span>
          </div>

          <div className="ff-doc-grid">
            {config.categories.map((category: DocCategory, index: number) => {
              const Icon = iconMap[category.icon] || Folder;
              const seriesTotal = category.items.filter((item: DocItem) => item.type === 'series').length;
              const docTotal = category.items.filter((item: DocItem) => item.type === 'doc').length;

              return (
                <button
                  key={category.id}
                  type="button"
                  className="ff-doc-card"
                  onClick={() => onSelectCategory(category)}
                >
                  <span className="ff-doc-card-index">{String(index + 1).padStart(2, '0')}</span>
                  <span style={{ minWidth: 0 }}>
                    <span
                      className="ff-doc-card-title"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}
                    >
                      <Icon className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                      {category.name}
                    </span>
                    <span className="ff-doc-card-sub" style={{ display: 'block' }}>
                      {seriesTotal > 0 &&
                        tReplace(
                          seriesTotal === 1 ? t.docs.seriesCountOne : t.docs.seriesCount,
                          { count: seriesTotal }
                        )}
                      {seriesTotal > 0 && docTotal > 0 && ' · '}
                      {docTotal > 0 &&
                        tReplace(docTotal === 1 ? t.docs.docCountOne : t.docs.docCount, {
                          count: docTotal,
                        })}
                    </span>
                  </span>
                  <ChevronRight className="ff-doc-card-arrow h-4 w-4" />
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {siteData?.footer && <Footer data={siteData.footer} />}
    </div>
  );
}
