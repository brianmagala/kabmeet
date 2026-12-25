import { PageHero } from '../components/ui';

export function KabstreamPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PageHero prompt="kabstream --live" title="Kabstream">
        Live streams to study with: code, cyber security, networks and more.
      </PageHero>
    </div>
  );
}
