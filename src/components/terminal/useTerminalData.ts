/**
 * useTerminalData — load the JSON indexes needed by terminal mode.
 *
 * 博客、开发日志、文档和站点信息全部走后端接口，与网页端共用一套缓存。
 */

'use client';

import { useEffect, useState } from 'react';
import type {
  TerminalData,
  TerminalDocsIndex,
  TerminalNotesIndex,
  TerminalSiyuanIndex,
  TerminalSiteData,
} from './types';
import { fetchArticles } from '@/lib/api/articles';
import { fetchDocsTree } from '@/lib/api/docs';
import { fetchNotes } from '@/lib/api/notes';
import { fetchSiyuanCache, fetchSiyuanOverview } from '@/lib/api/siyuan';
import { fetchSiteData } from '@/lib/api/site';

export function useTerminalData(): TerminalData {
  const [data, setData] = useState<TerminalData>({
    blog: null,
    notes: null,
    docs: null,
    siyuan: null,
    site: null,
    loading: true,
  });

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const [posts, notesPayload, docsTree, site] = await Promise.all([
          fetchArticles().catch(() => null),
          fetchNotes().catch(() => null),
          fetchDocsTree().catch(() => null),
          fetchSiteData().catch(() => null),
        ]);

        if (mounted) {
          const blog: TerminalData['blog'] = posts
            ? {
                title: 'SAKURAIN 博客',
                description: '博弈算法、量化系统、数据分析与 Web 工程',
                posts,
              }
            : null;
          const notes: TerminalNotesIndex | null = notesPayload
            ? {
                title: notesPayload.title,
                description: notesPayload.description,
                notes: notesPayload.notes.map((note) => ({
                  ...note,
                  mood: note.difficulty,
                })),
              }
            : null;
          const docs: TerminalDocsIndex | null = docsTree
            ? {
                title: docsTree.title,
                description: docsTree.description,
                categories: docsTree.categories.map((category) => ({
                  id: category.id,
                  title: category.name,
                  description: '',
                  items: category.items.map((item) =>
                    item.type === 'series'
                      ? {
                          id: item.id,
                          type: 'series' as const,
                          title: item.title,
                          description: item.description,
                          icon: item.icon,
                          chapters: item.chapters.map((chapter) => ({
                            id: chapter.id,
                            title: chapter.title,
                            description: chapter.description,
                            path: chapter.path,
                            order: chapter.order,
                          })),
                        }
                      : {
                          id: item.id,
                          type: 'article' as const,
                          title: item.title,
                          description: item.description,
                          path: item.path,
                          icon: item.icon,
                        }
                  ),
                })),
              }
            : null;
          const siteIndex: TerminalSiteData | null = site
            ? {
                meta: {
                  title: site.meta.title,
                  description: site.meta.description,
                },
                navigation: {
                  logo: site.navigation.logo,
                  links: site.navigation.links,
                },
              }
            : null;
          setData((prev) => ({ ...prev, blog, notes, docs, site: siteIndex, loading: false }));
        }
      } catch (error) {
        console.error('[Terminal] failed to load content indexes:', error);
        if (mounted) {
          setData((prev) => ({ ...prev, loading: false }));
        }
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadSiyuan = async () => {
      const overview = await fetchSiyuanOverview();
      if (!overview.notebooks.length) return;

      const notebooks: TerminalSiyuanIndex['notebooks'] = [];
      for (const notebook of overview.notebooks) {
        const payload = await fetchSiyuanCache(notebook.notebook_id, 'all');
        if (!payload) continue;
        notebooks.push({
          id: notebook.notebook_id,
          docs: payload.entries.map((entry) => ({
            id: entry.id,
            title: entry.title,
          })),
        });
      }

      if (mounted && notebooks.length) {
        setData((prev) => ({ ...prev, siyuan: { notebooks } }));
      }
    };

    loadSiyuan().catch((error) => {
      console.error('[Terminal] failed to load SiYuan cache:', error);
    });

    return () => {
      mounted = false;
    };
  }, []);

  return data;
}
