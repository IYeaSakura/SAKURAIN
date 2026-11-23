'use client';

import dynamic from 'next/dynamic';
import { PageLoader } from '@/components/ui/page-loader';

/**
 * Phase 1: /about is a heavy client-side page (effects / Context / browser APIs
 * are deeply coupled), so load it dynamically with ssr:false to avoid accessing
 * window/document during SSR.
 */
const AboutPage = dynamic(() => import('./AboutPage'), {
  ssr: false,
  loading: () => <PageLoader />,
});

export default function AboutPageLoader() {
  return <AboutPage />;
}
