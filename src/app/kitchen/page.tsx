import type { Metadata } from 'next';
import { KitchenScreen } from '@/components/kitchen/KitchenScreen';

export const metadata: Metadata = {
  title: 'Kitchen — SAKURAIN',
  description: '菜谱合集：家常快手菜的做法、配料与关键步骤记录。',
};

export default function Page() {
  return <KitchenScreen />;
}
