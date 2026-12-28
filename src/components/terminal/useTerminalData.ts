/**
 * useTerminalData — load the JSON indexes needed by terminal mode.
 *
 * Fetches /data/blog.json, /data/notes.json, /data/docs.json and
 * /data/site-data.json once on mount. These are static files generated at
 * build time, so the terminal can browse content without SSR.
 */

'use client';

import { useEffect, useState } from 'react';
import type { TerminalData } from './types';
import { CACHE_TTL, cachedJson } from '@/lib/client-cache';

export function useTerminalData(): TerminalData {
  const [data, setData] = useState<TerminalData>({
    blog: null,
    notes: null,
    docs: null,
    site: null,
    loading: true,
  });

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const [blog, notes, docs, site] = await Promise.all([
          cachedJson<TerminalData['blog']>('/data/blog.json', {
            ttl: CACHE_TTL.staticData,
          }).catch(() => null),
          cachedJson<TerminalData['notes']>('/data/notes.json', {
            ttl: CACHE_TTL.staticData,
          }).catch(() => null),
          cachedJson<TerminalData['docs']>('/data/docs.json', {
            ttl: CACHE_TTL.staticData,
          }).catch(() => null),
          cachedJson<TerminalData['site']>('/data/site-data.json', {
            ttl: CACHE_TTL.staticData,
          }).catch(() => null),
        ]);

        if (mounted) {
          setData({ blog, notes, docs, site, loading: false });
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

  return data;
}
