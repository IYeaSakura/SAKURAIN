import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RecipeScreen } from '@/components/kitchen/RecipeScreen';

export const metadata: Metadata = {
  title: '菜谱 — SAKURAIN',
  description: '菜谱详情：配料、步骤与小贴士。',
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <RecipeScreen />
    </Suspense>
  );
}
