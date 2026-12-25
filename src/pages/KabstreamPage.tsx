import { Button, EmptyState, PageHero, Panel } from '../components/ui';
import { useKabmeet } from '../context/KabmeetContext';

export function KabstreamPage() {
  const { navigate } = useKabmeet();
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PageHero prompt="kabstream --live" title="Kabstream">
        Live streams to study with: code, cyber security, networks and more.
      </PageHero>
      <Panel className="mt-6">
        <EmptyState
          sticker="ship-it"
          title="We are building this page"
          action={
            <Button variant="outline" onClick={() => navigate('discover')}>
              See live sessions
            </Button>
          }
        >
          Going live from here opens soon. Until then, live sessions are on the Discover page.
        </EmptyState>
      </Panel>
    </div>
  );
}
