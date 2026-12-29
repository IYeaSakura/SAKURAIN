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

/**
 * 构建期静态数据是人手写的，可能缺 id / 图 bed id。
 * 这里补齐后再交给渲染层，避免校验不过把回退也一起废掉。
 */
export function normalizeMomentData(value: unknown): MomentData | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Partial<MomentData>;
  if (
    typeof data.title !== 'string' ||
    typeof data.description !== 'string' ||
    !Array.isArray(data.entries)
  ) {
    return null;
  }
  const entries: MomentEntry[] = [];
  data.entries.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object') return;
    const entry = raw as Partial<MomentEntry>;
    if (typeof entry.date !== 'string' || !entry.caption) return;
    const photos = Array.isArray(entry.photos) ? entry.photos : [];
    entries.push({
      id: typeof entry.id === 'string' ? entry.id : `moment-${index}`,
      date: entry.date,
      caption: {
        zh: typeof entry.caption.zh === 'string' ? entry.caption.zh : '',
        en: typeof entry.caption.en === 'string' ? entry.caption.en : '',
      },
      text: typeof entry.text === 'string' ? entry.text : undefined,
      photos: photos
        .map((photo, photoIndex) => ({
          id: photo && typeof photo.id === 'string' ? photo.id : `img-${index}-${photoIndex}`,
          src: photo && typeof photo.src === 'string' ? photo.src : '',
        }))
        .filter((photo) => photo.src),
    });
  });
  return { title: data.title, description: data.description, entries };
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
    const raw = await cachedJson<unknown>(MOMENTS_FALLBACK_URL, {
      ttl: CACHE_TTL.staticData,
      persist: true,
    });
    const normalized = normalizeMomentData(raw);
    if (!normalized) throw new Error('invalid moments fallback data');
    onUpdate?.(normalized);
    return normalized;
  }
}
