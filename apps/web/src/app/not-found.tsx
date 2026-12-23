import { PhasePlaceholder } from '@/components/layout/PhasePlaceholder';

export default function NotFound() {
  return (
    <PhasePlaceholder
      eyebrow="404"
      title="Page not found"
      description="This page doesn't exist, or it hasn't been built yet."
    />
  );
}
