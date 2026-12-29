/**
 * 把站点上的 feed 路径代理到后端。
 *
 * feed 由 sakurain-api 运行时生成，站点是纯静态导出，不参与构建；
 * 这里只做转发，让读者仍然可以用 sakurain.net 上的旧地址订阅。
 */
const API_ORIGIN = 'https://api.sakurain.net';

const CONTENT_TYPES: Record<string, string> = {
  '/feed.xml': 'application/rss+xml; charset=utf-8',
  '/atom.xml': 'application/atom+xml; charset=utf-8',
  '/feed.json': 'application/feed+json; charset=utf-8',
};

export async function proxyFeed(request: Request, upstreamPath: string): Promise<Response> {
  try {
    const upstream = await fetch(`${API_ORIGIN}${upstreamPath}`, {
      headers: { accept: request.headers.get('accept') ?? '*/*' },
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        'content-type': CONTENT_TYPES[upstreamPath] ?? 'application/xml; charset=utf-8',
        'cache-control': 'public, max-age=60, s-maxage=300',
      },
    });
  } catch (error) {
    console.error('feed proxy failed', upstreamPath, error);
    return new Response('Feed is temporarily unavailable.', {
      status: 502,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }
}
