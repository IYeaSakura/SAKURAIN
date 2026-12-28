/**
 * Moments 数据客户端：优先读 sakurain-api，失败时回退到构建期静态数据。
 */

import { API_BASE } from '@/config/version';
import { CACHE_TTL, cachedJson } from '@/lib/client-cache';
import type { MomentData, MomentEntry, MomentImage } from '@/types';

const MOMENTS_API_URL = `${API_BASE}/api/moments`;
const MOMENTS_FALLBACK_URL = '/data/moments.json';

function isMomentImage(value: unknown): value is MomentImage {
  if (!value || typeof value !== 'object') return false;
  const image = value as Partial<MomentImage>;
  return typeof image.id === 'string' && typeof image.src === 'string';
}

function isMomentEntry(value: unknown): value is MomentEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<MomentEntry>;
  return (
    typeof entry.id === 'string' &&
    typeof entry.date === 'string' &&
    !!entry.caption &&
    typeof entry.caption.zh === 'string' &&
    typeof entry.caption.en === 'string' &&
    Array.isArray(entry.photos) &&
    entry.photos.every(isMomentImage)
  );
}

export function isMomentData(value: unknown): value is MomentData {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<MomentData>;
  return (
    typeof data.title === 'string' &&
    typeof data.description === 'string' &&
    Array.isArray(data.entries) &&
    data.entries.every(isMomentEntry)
  );
}

export async function fetchMoments(
  onUpdate?: (data: MomentData) => void
): Promise<MomentData> {
  try {
    return await cachedJson<MomentData>(MOMENTS_API_URL, {
      ttl: CACHE_TTL.apiList,
      persist: true,
      validate: isMomentData,
      onUpdate,
    });
  } catch (error) {
    console.warn('[moments] backend unavailable, using static fallback:', error);
    return cachedJson<MomentData>(MOMENTS_FALLBACK_URL, {
      ttl: CACHE_TTL.staticData,
      persist: true,
      validate: isMomentData,
      onUpdate,
    });
  }
}
