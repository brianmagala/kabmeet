import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/layout/PhasePlaceholder';

export const metadata: Metadata = { title: 'Classes — Kabmeet' };

export default function ClassesPage() {
  return (
    <PhasePlaceholder
      eyebrow="Virtual classes"
      title="Private classes"
      description="Lecturer-created classes restricted to selected students, with automatic attendance and CSV export."
      phase="Phase 5"
    />
  );
}
