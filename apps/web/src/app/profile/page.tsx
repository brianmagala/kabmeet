import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/layout/PhasePlaceholder';

export const metadata: Metadata = { title: 'Profile — Kabmeet' };

export default function ProfilePage() {
  return (
    <PhasePlaceholder
      eyebrow="Account"
      title="Your profile"
      description="Your name, department, avatar and role. Editing and your session history will appear here."
      phase="Phase 1"
    />
  );
}
