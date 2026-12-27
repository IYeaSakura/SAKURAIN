'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PageLoader } from '@/components/ui/page-loader';
import { getArticlePath } from '@/lib/api/articles';

/** 旧 /blog/<slug> 链接兼容：文章正文现在统一由 /blog/read?slug= 运行时加载。 */
export default function LegacyBlogRedirect({ slug }: { slug: string }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(getArticlePath(slug));
  }, [router, slug]);

  return <PageLoader />;
}
