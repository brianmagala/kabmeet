import { Button, EmptyState, PageHero, Panel } from '../components/ui';
import { useKabmeet } from '../context/KabmeetContext';

export function StreaksPage() {
  const { navigate } = useKabmeet();
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PageHero prompt="streak --today" title="Streaks">
        Learn a little every day and keep your streak.
      </PageHero>
      <Panel className="mt-6">
        <EmptyState
          sticker="need-a-break"
          title="We are building this page"
          action={
            <Button variant="outline" onClick={() => navigate('profile')}>
              Open my profile
            </Button>
          }
        >
          Your streak and badges already count. Until this page opens, you find them on your profile.
        </EmptyState>
      </Panel>
    </div>
  );
}
