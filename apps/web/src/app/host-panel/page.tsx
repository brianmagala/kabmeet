import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/layout/PhasePlaceholder';

export const metadata: Metadata = { title: 'Host Panel — Kabmeet' };

export default function HostPanelPage() {
  return (
    <PhasePlaceholder
      eyebrow="Host panel"
      title="Session controls"
      description="Approve speakers, mute or remove participants, manage the waiting room and lock chat during a session."
      phase="Phase 3"
    />
  );
}
