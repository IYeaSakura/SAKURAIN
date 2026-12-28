/**
 * 客户端数据缓存层（纯浏览器，兼容 Next.js 静态导出）。
 *
 * 目标：
 * - 同一份数据在一次会话内只请求一次；过期后先用旧数据渲染，再在后台重验证
 *   （stale-while-revalidate），界面不会因为后台刷新而闪烁。
 * - 跨页面/刷新保留在 localStorage，TTL 到期前不重复请求。
 * - 同一 URL 的并发请求合并为一个 Promise。
 * - 网络失败时回退到旧缓存；没有缓存才抛错。
 *
 * 说明：只缓存 GET 的公开数据，不缓存写请求和任何凭据。静态导出下没有
 * 服务端运行时，所有逻辑都在浏览器里完成。
 */

const STORAGE_PREFIX = 'sakurain:cache:v1:';
const STORAGE_VERSION = 1;

interface CacheRecord<T> {
  version: number;
  data: T;
  storedAt: number;
  expiresAt: number;
}

export interface CachedResourceOptions<T> {
  /** 新鲜期（毫秒）。超过后触发后台重验证。默认 5 分钟。 */
  ttl?: number;
  /** 是否写入 localStorage 跨刷新复用。默认 true。 */
  persist?: boolean;
  /** 过期后先返回旧值并在后台刷新。默认 true；false 时等待网络。 */
  staleWhileRevalidate?: boolean;
  /** 忽略缓存强制走网络。 */
  force?: boolean;
  /** 校验从缓存/网络拿到的数据是否可用。 */
  validate?: (value: unknown) => value is T;
  /** 后台重验证拿到新数据时回调（可多次调用，每个调用方各注册一个）。 */
  onUpdate?: (data: T) => void;
}

export const CACHE_TTL = {
  /** 构建期生成的静态 JSON（site-data / friends / moments / playlist 等） */
  staticData: 10 * 60 * 1000,
  /** sakurain-api 列表类接口 */
  apiList: 2 * 60 * 1000,
  /** sakurain-api 详情类接口 */
  apiDetail: 5 * 60 * 1000,
  /** 评论更新频繁，短 TTL + 写操作后主动失效 */
  comments: 30 * 1000,
  /** 友链连通性检测每 3 小时一轮，读接口缓存 5 分钟足够 */
  friendsStatus: 5 * 60 * 1000,
  /** 菜谱等内容 */
  content: 10 * 60 * 1000,
} as const;

type MemoryRecord = CacheRecord<unknown>;

const memory = new Map<string, MemoryRecord>();
const inflight = new Map<string, Promise<unknown>>();
const listeners = new Map<string, Set<(data: unknown) => void>>();

function canUseStorage(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function storageKey(key: string): string {
  return `${STORAGE_PREFIX}${key}`;
}

function readPersisted<T>(key: string): CacheRecord<T> | null {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(storageKey(key));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheRecord<T>;
    if (!parsed || parsed.version !== STORAGE_VERSION) return null;
    if (typeof parsed.expiresAt !== 'number' || typeof parsed.storedAt !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

function writePersisted<T>(key: string, record: CacheRecord<T>): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(storageKey(key), JSON.stringify(record));
  } catch {
    // 配额满或隐私模式：放弃持久化，内存缓存仍生效。
  }
}

function removePersisted(key: string): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(storageKey(key));
  } catch {
    /* ignore */
  }
}

function getRecord<T>(key: string, persist: boolean): CacheRecord<T> | null {
  const fromMemory = memory.get(key) as CacheRecord<T> | undefined;
  if (fromMemory) return fromMemory;
  if (!persist) return null;
  const persisted = readPersisted<T>(key);
  if (persisted) {
    memory.set(key, persisted as MemoryRecord);
    return persisted;
  }
  return null;
}

function saveRecord<T>(key: string, data: T, ttl: number, persist: boolean): CacheRecord<T> {
  const now = Date.now();
  const record: CacheRecord<T> = {
    version: STORAGE_VERSION,
    data,
    storedAt: now,
    expiresAt: now + ttl,
  };
  memory.set(key, record as MemoryRecord);
  if (persist) writePersisted(key, record);
  return record;
}

function notify<T>(key: string, data: T): void {
  const set = listeners.get(key);
  if (!set) return;
  // 监听器只针对本次重验证：通知完即清空，避免组件卸载后残留。
  listeners.delete(key);
  for (const listener of set) {
    try {
      (listener as (value: T) => void)(data);
    } catch (error) {
      console.error('[cache] listener failed:', error);
    }
  }
}

/**
 * 通用的缓存资源读取。loader 只在缓存缺失、过期或 force 时执行。
 */
export async function cachedResource<T>(
  key: string,
  loader: () => Promise<T>,
  options: CachedResourceOptions<T> = {}
): Promise<T> {
  const {
    ttl = CACHE_TTL.apiList,
    persist = true,
    staleWhileRevalidate = true,
    force = false,
    validate,
    onUpdate,
  } = options;

  const isValid = (value: unknown): value is T => !validate || validate(value);

  const cached = getRecord<T>(key, persist);
  const usable = cached && isValid(cached.data) ? cached : null;
  const fresh = usable && Date.now() < usable.expiresAt;

  const revalidate = (): Promise<T> => {
    const existing = inflight.get(key);
    if (existing && !force) return existing as Promise<T>;
    const pending = (async () => {
      try {
        const data = await loader();
        if (!isValid(data)) {
          throw new Error(`[cache] invalid payload for ${key}`);
        }
        saveRecord(key, data, ttl, persist);
        notify(key, data);
        return data;
      } catch (error) {
        listeners.delete(key);
        // 网络失败但有旧数据时继续用旧数据，避免页面直接空白。
        if (usable) {
          console.warn(`[cache] revalidate failed, using stale data for ${key}:`, error);
          return usable.data;
        }
        throw error;
      } finally {
        inflight.delete(key);
      }
    })();
    inflight.set(key, pending);
    return pending;
  };

  const registerUpdate = () => {
    if (!onUpdate) return;
    let set = listeners.get(key);
    if (!set) {
      set = new Set();
      listeners.set(key, set);
    }
    set.add(onUpdate as (value: unknown) => void);
  };

  if (force) {
    registerUpdate();
    return revalidate();
  }

  if (fresh && usable) {
    return usable.data;
  }

  if (usable) {
    // 已过期：返回旧值，同时发起一次后台重验证（同一 key 只发起一次）。
    if (staleWhileRevalidate) {
      registerUpdate();
      void revalidate().catch(() => {
        /* 后台失败已记录，旧数据仍然可用 */
      });
      return usable.data;
    }
    registerUpdate();
    return revalidate();
  }

  registerUpdate();
  return revalidate();
}

function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

/**
 * 读取 JSON 接口/静态文件的缓存封装。
 */
export function cachedJson<T>(
  url: string,
  options: CachedResourceOptions<T> & {
    /** 额外请求头，例如 Accept。 */
    headers?: Record<string, string>;
    /** 透传给 fetch 的 signal。 */
    signal?: AbortSignal;
  } = {}
): Promise<T> {
  const { headers, signal, ...cacheOptions } = options;
  const key = options.force ? `${url}` : url;
  return cachedResource<T>(
    key,
    async () => {
      const response = await fetch(url, {
        headers: { Accept: 'application/json', ...headers },
        // 让浏览器/代理对过期数据做条件请求，避免无条件整包下载。
        cache: 'no-cache',
        signal,
      });
      if (!response.ok) {
        throw new Error(`请求失败（HTTP ${response.status}）: ${url}`);
      }
      return (await response.json()) as T;
    },
    cacheOptions
  );
}

/**
 * 让某个 key（或带该前缀的所有 key）失效，例如评论提交/删除后清掉列表缓存。
 * 同时清掉内存、localStorage 与正在进行的请求记录。
 */
export function invalidateCache(keyOrPrefix: string, options: { prefix?: boolean } = {}): void {
  const match = (key: string) =>
    options.prefix ? key.startsWith(keyOrPrefix) : key === keyOrPrefix;

  for (const key of Array.from(memory.keys())) {
    if (match(key)) memory.delete(key);
  }
  for (const key of Array.from(inflight.keys())) {
    if (match(key)) inflight.delete(key);
  }
  if (typeof window !== 'undefined' && canUseStorage()) {
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const storageKeyName = window.localStorage.key(i);
        if (!storageKeyName || !storageKeyName.startsWith(STORAGE_PREFIX)) continue;
        const rawKey = storageKeyName.slice(STORAGE_PREFIX.length);
        if (match(rawKey)) toRemove.push(storageKeyName);
      }
      for (const storageKeyName of toRemove) window.localStorage.removeItem(storageKeyName);
    } catch {
      /* ignore */
    }
  }
}

/** 清空本缓存层写入的全部数据（调试/退出时可用）。 */
export function clearClientCache(): void {
  memory.clear();
  inflight.clear();
  if (typeof window !== 'undefined' && canUseStorage()) {
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const storageKeyName = window.localStorage.key(i);
        if (storageKeyName?.startsWith(STORAGE_PREFIX)) toRemove.push(storageKeyName);
      }
      for (const storageKeyName of toRemove) window.localStorage.removeItem(storageKeyName);
    } catch {
      /* ignore */
    }
  }
}

export function isValidArray<T>(value: unknown): value is T[] {
  return isArray(value);
}
