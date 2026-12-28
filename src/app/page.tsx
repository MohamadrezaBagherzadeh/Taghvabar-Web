import { TaghvabarApp } from '@/components/layout/TaghvabarApp';
import { needsFirstRunSetup } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const initialNeedsSetup = needsFirstRunSetup();
  return <TaghvabarApp initialNeedsSetup={initialNeedsSetup} />;
}
