import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/layout/PhasePlaceholder';

export const metadata: Metadata = { title: 'Communities — Kabmeet' };

export default function CommunitiesPage() {
  return (
    <PhasePlaceholder
      eyebrow="Communities"
      title="Clubs and spaces"
      description="IndabaX, KAB AI, Huawei Student Club and AWS Cloud Club spaces, each with its own sessions and members."
    />
  );
}
