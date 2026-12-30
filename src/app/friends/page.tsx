import type { Metadata } from "next";
import FriendsPageLoader from "@/components/friends/FriendsPageLoader";
import { buildMetadata } from '@/lib/seo';

/**
 * Friends Links —— Server Component shell.
 * The actual content is the full-page client component migrated from the legacy
 * Vite project src/pages/Friends/index.tsx.
 */
export const metadata: Metadata = buildMetadata({
  title: 'Friends Links',
  description: 'Friend links: people related to me, link recommendations, and demo sites.',
  path: '/friends',
});

export default function Page() {
  return <FriendsPageLoader />;
}
