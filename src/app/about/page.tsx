import type { Metadata } from 'next';
import AboutPageLoader from '@/components/about/AboutPageLoader';
import { buildMetadata } from '@/lib/seo';

/**
 * /about —— Server Component shell.
 * The actual content is the full-page client component migrated from the legacy
 * Vite project src/pages/About (Phase 1 pragmatic bootstrap).
 */
export const metadata: Metadata = buildMetadata({
  title: 'About',
  description: 'About Hosakii.Wayn: full-stack development, strategic interaction algorithms, and AI research, including tech stack, project data, and honors.',
  path: '/about',
});

export default function Page() {
  return <AboutPageLoader />;
}
