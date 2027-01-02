/*
 * SAKURAIN service worker.
 *
 * 策略：
 * - 导航请求 network-first，断网时回退到已缓存页面，再不行给 /offline.html。
 * - 构建产物（/_next/static、字体）cache-first，部署后靠新的缓存版本失效。
 * - 图片 stale-while-revalidate。
 * - API 和 Range 请求不缓存，交给浏览器。
 *
 * CACHE_VERSION 会在构建时由 scripts/finalize-pwa.js 替换成 BUILD_ID。
 */
const CACHE_VERSION = '__PWA_BUILD__';
const SHELL_CACHE = `sakurain-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `sakurain-runtime-${CACHE_VERSION}`;

const CORE_ASSETS = [
  '/',
  '/offline.html',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      await Promise.all(
        CORE_ASSETS.map(async (url) => {
          try {
            await cache.add(new Request(url, { cache: 'reload' }));
          } catch {
            // 单个资源缺失不该让整个 Service Worker 安装失败。
          }
        })
      );
      // 首次安装没有旧版本，立即接管；更新时留在 waiting，
      // 避免旧页面还在加载时新 SW 激活并删掉它的旧 chunk 缓存。
      if (!self.registration.active) {
        await self.skipWaiting();
      }
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith('sakurain-') &&
              key !== SHELL_CACHE &&
              key !== RUNTIME_CACHE
          )
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(RUNTIME_CACHE);
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then(async (response) => {
      if (response && response.ok) {
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })
    .catch(() => null);

  if (cached) return cached;

  const response = await network;
  return (
    response ||
    new Response('', { status: 504, statusText: 'Offline' })
  );
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;

    const offline = await caches.match('/offline.html');
    if (offline) return offline;

    return new Response(
      '<!doctype html><meta charset="utf-8"><title>Offline</title><body style="font-family:system-ui;padding:2rem;background:#050a17;color:#e8eef7"><h1>暂时离线</h1><p>联网后再试一次。</p></body>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

// Next 静态导出用 /route.txt 承载客户端路由的 RSC 数据。
// 不缓存它的话，断网后点站内链接会直接失败；这里网络优先，
// 断网时至少能回到访问过的页面。
async function networkFirstText(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    const cached = await caches.match(request, { ignoreSearch: true });
    return (
      cached ||
      new Response('', { status: 503, statusText: 'Offline' })
    );
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (url.pathname === '/sw.js') return;
  if (request.headers.has('range')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.pathname.endsWith('.txt')) {
    event.respondWith(networkFirstText(request));
    return;
  }

  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/fonts/') ||
    url.pathname === '/manifest.webmanifest'
  ) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (request.destination === 'image') {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  if (['script', 'style', 'font'].includes(request.destination)) {
    event.respondWith(cacheFirst(request));
  }
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
