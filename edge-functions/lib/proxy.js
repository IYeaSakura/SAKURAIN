/**
 * 把老的边缘函数请求转发到 sakurain-api。
 *
 * 弹幕和 RSS 订阅的事实源已经搬到后端；这里保留一层薄代理，让还在访问
 * /api/danmaku/* 与 /api/feed/* 的旧客户端继续能用。
 *
 * 想回退到原来的 KV 实现：在 EdgeOne 环境变量里设 BACKEND_API_BASE=kv。
 */

const DEFAULT_BACKEND = 'https://api.sakurain.net';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

const FORWARD_HEADERS = [
  'content-type',
  'accept',
  'x-timestamp',
  'x-nonce',
  'x-signature',
  'authorization',
  'x-forwarded-for',
  'x-real-ip',
];

export function corsPreflight() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers':
        'Content-Type, X-Timestamp, X-Nonce, X-Signature, Authorization',
      'Access-Control-Max-Age': '86400',
      ...SECURITY_HEADERS,
    },
  });
}

export async function proxyToBackend(context, path) {
  const env = context.env || {};
  if (env.BACKEND_API_BASE === 'kv') return null;

  const request = context.request;
  if (request.method === 'OPTIONS') return corsPreflight();

  const base = env.BACKEND_API_BASE || DEFAULT_BACKEND;
  const url = new URL(request.url);
  const target = `${base.replace(/\/$/, '')}${path}${url.search}`;

  const headers = new Headers();
  FORWARD_HEADERS.forEach((name) => {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  });
  if (!headers.has('x-forwarded-for')) {
    const ip = request.headers.get('cf-connecting-ip');
    if (ip) headers.set('x-forwarded-for', ip);
  }

  const init = { method: request.method, headers, redirect: 'follow' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.text();
  }

  const response = await fetch(target, init);
  const outHeaders = new Headers();
  response.headers.forEach((value, key) => {
    if (key === 'content-encoding' || key === 'content-length' || key === 'transfer-encoding') return;
    outHeaders.set(key, value);
  });
  outHeaders.set('Access-Control-Allow-Origin', '*');
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => outHeaders.set(key, value));
  outHeaders.set('X-Backend-Proxy', '1');

  return new Response(response.body, { status: response.status, headers: outHeaders });
}
