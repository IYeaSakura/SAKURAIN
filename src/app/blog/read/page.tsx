import type { Metadata } from 'next';
import { Suspense } from 'react';
import BlogPostQuery from '@/components/blog/BlogPostQuery';
import { PageLoader } from '@/components/ui/page-loader';

export const metadata: Metadata = {
  title: '文章 — SAKURAIN',
  description: 'SAKURAIN 的个人博客文章。',
};

export default function Page() {
  return (
    <Suspense fallback={<PageLoader />}>
      <BlogPostQuery />
    </Suspense>
  );
}
