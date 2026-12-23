import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/layout/PhasePlaceholder';

export const metadata: Metadata = { title: 'Sign in — Kabmeet' };

export default function LoginPage() {
  return (
    <PhasePlaceholder
      eyebrow="Accounts"
      title="Sign in"
      description="Sign in with your university account. Roles (member, speaker, moderator, host, lecturer, admin) are enforced on the server."
      phase="Phase 1"
    />
  );
}
