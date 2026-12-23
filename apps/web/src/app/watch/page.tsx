import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/layout/PhasePlaceholder';

export const metadata: Metadata = { title: 'Watch — Kabmeet' };

export default function WatchPage() {
  return (
    <PhasePlaceholder
      eyebrow="Watch"
      title="Live stream player"
      description="YouTube-style live viewing with top and live chat, pinned messages, reactions, Q&A and polls."
      phase="Phase 4"
    />
  );
}
