/**
 * 兼容层：优先转发到 sakurain-api；BACKEND_API_BASE=kv 时回退旧 KV 实现。
 * 事实源在后端，这里只是让老客户端继续可用。
 */

import { handleBatchGet } from '../../lib/feed.js';
import { proxyToBackend } from '../../lib/proxy.js';

export default async function onRequest(context) {
  const proxied = await proxyToBackend(context, '/api/feed/batch-get');
  if (proxied) return proxied;
  return handleBatchGet(context.request, context.env);
}
