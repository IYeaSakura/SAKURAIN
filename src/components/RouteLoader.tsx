'use client';

import { PageLoader } from '@/components/ui/page-loader';

/**
 * 路由级 Suspense fallback（各 app 目录下 loading.tsx 用的就是它）。
 *
 * 具体长相统一收在 components/ui/page-loader.tsx，这里只保留这个名字，
 * 免得十几个 loading.tsx 一起改。
 */
export function RouteLoader() {
  return <PageLoader />;
}
