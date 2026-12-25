import { useState } from 'react';
import { PageHero } from '../components/ui';
import type { StartChoices } from '../lib/startChoices';
import { DevicePreview } from '../video/DevicePreview';
import { savedDevices } from '../video/devices';

export function DeviceCheckPage() {
  const [choices, setChoices] = useState<StartChoices>(() => ({ camera: true, microphone: true, screen: false, ...savedDevices() }));
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PageHero prompt="check --camera --connection" title="Camera and connection check">
        See if this device can send and receive video before a class starts.
      </PageHero>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <DevicePreview value={choices} onChange={setChoices} />
      </div>
    </div>
  );
}
