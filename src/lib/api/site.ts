/**
 * 站点基础信息客户端：meta、页脚、导航都从 sakurain-api 读取，
 * 后台改完立即生效，构建产物里不再保留站点信息副本。
 */

import { API_BASE } from '@/config/version';
import { CACHE_TTL, cachedJson } from '@/lib/client-cache';
import type { SiteData } from '@/types';

const SITE_API_URL = `${API_BASE}/api/site`;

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
  return cachedJson<SiteData>(SITE_API_URL, {
    ttl: CACHE_TTL.apiList,
    persist: true,
    validate: isSiteData,
    onUpdate,
  });
}
