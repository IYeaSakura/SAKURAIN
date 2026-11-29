/**
 * 兼容层：优先转发到 sakurain-api；BACKEND_API_BASE=kv 时回退旧 KV 实现。
 * 带 ?source=kv 时强制走旧 KV（只用于把老弹幕迁到后端，迁完可删这段）。
 */

import { handleList } from '../../lib/danmaku.js';
import { proxyToBackend } from '../../lib/proxy.js';

export default async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.searchParams.get('source') === 'kv') {
    return handleList(context.request, context.env);
  }
  const proxied = await proxyToBackend(context, '/api/danmaku/list');
  if (proxied) return proxied;
  return handleList(context.request, context.env);
}
