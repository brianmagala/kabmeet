import { PageHero } from '../components/ui';

export function StreaksPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PageHero prompt="streak --today" title="Streaks">
        Learn a little every day and keep your streak.
      </PageHero>
    </div>
  );
}
