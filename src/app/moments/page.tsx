import type { Metadata } from 'next';
import { MomentsPage } from '@/components/moments/MomentsPage';

/**
 * /moments —— Server Component shell for the moments gallery page.
 */
export const metadata: Metadata = {
  title: '动态 | SAKURAIN',
  description: '生活里的片段与快照。',
};

export default function Page() {
  return <MomentsPage />;
}
