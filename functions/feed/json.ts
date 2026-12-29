import { proxyFeed } from '../_feed-proxy';

export async function onRequestGet(context: { request: Request }) {
  return proxyFeed(context.request, '/feed.json');
}
