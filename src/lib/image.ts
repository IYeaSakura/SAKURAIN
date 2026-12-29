/**
 * 图片地址工具。
 *
 * 思源同步下来的图会同时保留原图和后端生成的压缩版（`<原名>.opt.webp`），
 * 通过 `?v=opt` 区分。列表、正文里默认用压缩版，查看器里再按需切原图。
 */

const SIYUAN_ASSET_MARKER = '/api/siyuan/assets/';

const VARIANT_PARAM = 'v';

/** 是否是思源资产地址（只有这类地址后端才认 `?v=opt`）。 */
export function isSiyuanAsset(url: string): boolean {
  if (!url) return false;
  return url.includes(SIYUAN_ASSET_MARKER);
}

/** 去掉已有的变体参数，拿到原图地址。 */
export function originalImageUrl(url: string): string {
  if (!url) return url;
  const [base, query] = url.split('?');
  if (!query) return url;
  const kept = query
    .split('&')
    .filter((part) => part && !part.startsWith(`${VARIANT_PARAM}=`));
  return kept.length ? `${base}?${kept.join('&')}` : base;
}

/** 拿到压缩版地址；非思源资产或已经带参数时原样返回。 */
export function optimizedImageUrl(url: string): string {
  if (!isSiyuanAsset(url)) return url;
  const [base, query] = url.split('?');
  const params = new URLSearchParams(query || '');
  if (params.get(VARIANT_PARAM)) return url;
  params.set(VARIANT_PARAM, 'opt');
  return `${base}?${params.toString()}`;
}

/** 判断地址是否已经指向压缩版。 */
export function isOptimizedImageUrl(url: string): boolean {
  if (!url) return false;
  const [, query] = url.split('?');
  if (!query) return false;
  return new URLSearchParams(query).get(VARIANT_PARAM) === 'opt';
}
