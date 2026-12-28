/**
 * 图片缓存层（浏览器 Cache API + Blob URL），兼容静态导出。
 *
 * - 同源图片会缓存到 Cache Storage，7 天内直接复用，过期后重新请求一次
 *   （失败则继续用旧图）；跨域图片绕开 Cache API，交给浏览器 HTTP 缓存，
 *   避免没有 CORS 的图床在控制台反复报错。
 * - 不缓存 data:/blob: 以及不透明响应（拿不到内容，无法可靠复用）。
 * - 同一张图的并发请求合并；Blob URL 在本会话内复用，避免反复解码。
 * - 如果远程图不允许跨域读取，调用方会回退到原始 URL，图片照常显示。
 */

const IMAGE_CACHE_NAME = 'sakurain-images-v1';
const META_STORAGE_KEY = 'sakurain:image-cache-meta:v1';
/** 图片内容 7 天过期，到期重新验证。 */
export const IMAGE_CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
const MAX_CACHED_IMAGES = 300;

const objectUrls = new Map<string, string>();
const pending = new Map<string, Promise<string>>();

let metaCache: Record<string, number> | null = null;

function canUseCacheStorage(): boolean {
  return typeof window !== 'undefined' && typeof caches !== 'undefined';
}

function isCacheableUrl(url: string): boolean {
  return url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/');
}

/** 跨域图片若未开放 CORS，fetch 会失败；这类图直接交给浏览器 HTTP 缓存。 */
function isCrossOrigin(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    return new URL(url, window.location.href).origin !== window.location.origin;
  } catch {
    return true;
  }
}

function readMeta(): Record<string, number> {
  if (metaCache) return metaCache;
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    metaCache = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    metaCache = {};
  }
  return metaCache;
}

function writeMeta(meta: Record<string, number>): void {
  metaCache = meta;
  try {
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    /* 配额满/隐私模式时只保留内存缓存 */
  }
}

function touchMeta(url: string, timestamp: number): void {
  const meta = readMeta();
  meta[url] = timestamp;
  const keys = Object.keys(meta);
  if (keys.length > MAX_CACHED_IMAGES) {
    keys
      .sort((a, b) => (meta[a] ?? 0) - (meta[b] ?? 0))
      .slice(0, keys.length - MAX_CACHED_IMAGES)
      .forEach((key) => {
        delete meta[key];
        objectUrls.delete(key);
        if (canUseCacheStorage()) {
          caches.open(IMAGE_CACHE_NAME).then((cache) => cache.delete(key)).catch(() => {});
        }
      });
  }
  writeMeta(meta);
}

/** 已在本会话中解码过的图片直接返回 Blob URL（同步，首屏不闪）。 */
export function getCachedImageUrl(url: string): string | undefined {
  return objectUrls.get(url);
}

async function fetchImageResponse(url: string): Promise<Response> {
  const response = await fetch(url, {
    mode: 'cors',
    credentials: 'omit',
    cache: 'no-cache',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw new Error(`图片加载失败（HTTP ${response.status}）: ${url}`);
  // 只缓存能读取内容的正常响应；opaque 响应读不到内容。
  if (response.type !== 'basic' && response.type !== 'cors') {
    throw new Error(`图片响应类型不支持缓存: ${url}`);
  }
  return response;
}

async function resolveImage(url: string): Promise<string> {
  if (!canUseCacheStorage()) return url;

  const cache = await caches.open(IMAGE_CACHE_NAME);
  const hit = await cache.match(url);
  const cachedAt = readMeta()[url] ?? 0;
  const fresh = !!hit && Date.now() - cachedAt < IMAGE_CACHE_TTL;

  let response: Response | undefined;
  if (fresh) {
    response = hit;
  } else {
    try {
      const fetched = await fetchImageResponse(url);
      await cache.put(url, fetched.clone()).catch(() => {});
      touchMeta(url, Date.now());
      response = fetched;
    } catch (error) {
      if (!hit) throw error;
      // 过期但网络失败：继续使用旧图，不让图片直接消失。
      response = hit;
    }
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  objectUrls.set(url, objectUrl);
  return objectUrl;
}

/** 读取图片的缓存 Blob URL；失败时由调用方回退到原 URL。 */
export function loadImageCached(url: string): Promise<string> {
  if (!isCacheableUrl(url)) return Promise.resolve(url);
  if (isCrossOrigin(url)) return Promise.resolve(url);
  if (!canUseCacheStorage()) return Promise.resolve(url);

  const existing = objectUrls.get(url);
  if (existing) return Promise.resolve(existing);

  const inflight = pending.get(url);
  if (inflight) return inflight;

  const task = resolveImage(url).finally(() => {
    pending.delete(url);
  });
  pending.set(url, task);
  return task;
}
