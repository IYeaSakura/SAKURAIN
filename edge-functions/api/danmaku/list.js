/**
 * 兼容层：优先转发到 sakurain-api；BACKEND_API_BASE=kv 时回退旧 KV 实现。
 * 事实源在后端，这里只是让老客户端继续可用。
 */

import { handleList } from '../../lib/danmaku.js';
import { proxyToBackend } from '../../lib/proxy.js';

export default async function onRequest(context) {
  const proxied = await proxyToBackend(context, '/api/danmaku/list');
  if (proxied) return proxied;
  return handleList(context.request, context.env);
}
