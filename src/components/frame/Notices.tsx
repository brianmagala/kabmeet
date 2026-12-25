import React from 'react';
import { WifiOff } from 'lucide-react';
import { useKabmeet } from '../../context/KabmeetContext';
import { useLoadingStage } from '../../hooks/useLoadingStage';
import { useOnlineStatus } from '../../hooks/usePWAInstall';
import { BeaconLoader } from '../KabmeetLoader';
import { Button } from '../ui';

/** Says plainly when the connection is gone or slow, and offers what helps. */
export function Notices() {
  const { pendingRequests, isSlowConnection, dataSaver, toggleDataSaver } = useKabmeet();
  const online = useOnlineStatus();
  const stage = useLoadingStage(pendingRequests > 0);

  if (!online) {
    return (
      <Notice icon={<WifiOff className="h-5 w-5 text-amber-gold" strokeWidth={2} aria-hidden="true" />}>
        You are offline. Chat messages will send when you are back.
      </Notice>
    );
  }
  if (pendingRequests === 0 || !(stage >= 2 || (isSlowConnection && stage >= 1))) return null;
  if (stage >= 4) {
    return <Notice icon={<BeaconLoader size="sm" stopped label="No connection" />}>We could not reach Kabmeet. Check your connection and try again.</Notice>;
  }
  return (
    <Notice
      icon={<BeaconLoader size="sm" label="Still trying" />}
      action={
        stage >= 3 &&
        !dataSaver && (
          <Button size="sm" onClick={toggleDataSaver}>
            Audio only
          </Button>
        )
      }
    >
      Your connection is slow. Still trying.
      {stage >= 3 && <span className="block text-muted">{dataSaver ? 'Data saver is on.' : 'Audio only needs much less data.'}</span>}
    </Notice>
  );
}

function Notice({ icon, action, children }: { icon: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="kab-notice">
      {icon}
      <div className="min-w-0 flex-1 text-xs leading-snug">{children}</div>
      {action}
    </div>
  );
}
