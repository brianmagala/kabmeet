import { PageHero } from '../components/ui';

export function DeviceCheckPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PageHero prompt="check --camera --connection" title="Camera and connection check">
        See if this device can send and receive video before a class starts.
      </PageHero>
    </div>
  );
}
