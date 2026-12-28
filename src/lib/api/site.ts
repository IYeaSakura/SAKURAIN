/**
 * 站点基础信息客户端：优先读 sakurain-api，失败时回退到构建期静态数据。
 */

import { API_BASE } from '@/config/version';
import { CACHE_TTL, cachedJson } from '@/lib/client-cache';
import type { SiteData } from '@/types';

const SITE_API_URL = `${API_BASE}/api/site`;
const SITE_FALLBACK_URL = '/data/site-data.json';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isSiteData(value: unknown): value is SiteData {
  if (!isRecord(value)) return false;
  return (
    isRecord(value.meta) &&
    isRecord(value.footer) &&
    isRecord(value.navigation) &&
    isRecord(value.techStack) &&
    isRecord(value.contact)
  );
}

export async function fetchSiteData(
  onUpdate?: (data: SiteData) => void
): Promise<SiteData> {
  try {
    return await cachedJson<SiteData>(SITE_API_URL, {
      ttl: CACHE_TTL.apiList,
      persist: true,
      validate: isSiteData,
      onUpdate,
    });
  } catch (error) {
    console.warn('[site] backend unavailable, using static fallback:', error);
    return cachedJson<SiteData>(SITE_FALLBACK_URL, {
      ttl: CACHE_TTL.staticData,
      persist: true,
      validate: isSiteData,
      onUpdate,
    });
  }
}
