import { cachedJson, CACHE_TTL } from './client-cache';

export interface SiyuanCachePayload {
  notebook_id: string;
  type: string;
  data: any;
  lastSync?: string;
}

export async function fetchSiyuanCache(notebookId: string, type = 'all') {
  const url = `${import.meta.env.VITE_API_BASE || ''}/api/siyuan/${notebookId}?type=${type}`;
  return cachedJson<SiyuanCachePayload>(url, {
    ttl: CACHE_TTL.apiDetail,
    persist: true,
  });
}

export async function syncSiyuan(notebookId?: string) {
  const url = `${import.meta.env.VITE_API_BASE || ''}/api/admin/siyuan/sync${notebookId ? `?notebook_id=${notebookId}` : ''}`;
  const res = await fetch(url, { method: 'POST', credentials: 'include' });
  if (!res.ok) throw new Error('Sync failed');
  return res.json();
}
