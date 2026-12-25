import React, { useId } from 'react';
import { useLoadingStage } from '../hooks/useLoadingStage';
import { SlowStageNotice, ThreadLoader } from './KabmeetMoments';

export type LoaderSize = 'xs' | 'sm' | 'md' | 'lg';

const BEACON_SIZE_PX: Record<LoaderSize, number> = {
  xs: 20,
  sm: 32,
  md: 64,
  lg: 96,
};

/**
 * Beacon: The main Kabmeet page and route loader.
 * Expanding Signal Green broadcast rings with a circling Sun Yellow satellite.
 */
export function BeaconLoader({
  size = 'lg',
  label = 'Loading Kabmeet',
  stopped = false,
  className = '',
}: {
  size?: LoaderSize;
  label?: string;
  stopped?: boolean;
  className?: string;
}) {
  const px = BEACON_SIZE_PX[size];

  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: px, height: px }}
    >
      <svg
        className={`kab-beacon ${stopped ? 'kab-beacon-stopped' : ''}`}
        viewBox="0 0 120 120"
        width={px}
        height={px}
        aria-hidden="true"
      >
        <circle className="ring" cx="60" cy="60" r="50" />
        <circle className="ring" cx="60" cy="60" r="50" />
        <circle className="ring" cx="60" cy="60" r="50" />
        <circle className="core" cx="60" cy="60" r="9" />
        <g className="orbit">
          <circle className="sun" cx="60" cy="16" r="4.5" />
        </g>
      </svg>
    </span>
  );
}

/**
 * Legacy Signal Prism alias preserved for compatibility while defaulting page states to Beacon.
 */
export function KabmeetSignalPrism({
  size = 'md',
  label = 'Loading',
  className = '',
}: {
  size?: LoaderSize;
  label?: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const px = BEACON_SIZE_PX[size];

  if (size === 'md' || size === 'lg') {
    return <BeaconLoader size={size} label={label} className={className} />;
  }

  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: px, height: px }}
    >
      <svg
        viewBox="0 0 120 120"
        width={px}
        height={px}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`kab-arc-${uid}`} x1="12" y1="12" x2="108" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--signal-green)" />
            <stop offset="100%" stopColor="var(--sun-yellow)" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="44" stroke="var(--indaba-deep-green)" strokeOpacity="0.3" strokeWidth="6" />
        <g className="kab-spin-cw">
          <circle
            cx="60"
            cy="60"
            r="44"
            stroke={`url(#kab-arc-${uid})`}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray="115 170"
          />
          <circle cx="60" cy="16" r="7" fill="var(--sun-yellow)" />
        </g>
        <circle cx="60" cy="60" r="14" fill="var(--signal-green)" />
      </svg>
    </span>
  );
}

/**
 * Full section / page loading stage.
 * Waits 0.4 s before showing anything so fast loads never flash,
 * then displays Beacon (page/route) or Thread (entering room/stream),
 * escalates slow messaging at 3 s & 8 s, and stops cleanly at 20 s with Retry.
 */
export function KabmeetLoadingCard({
  label = 'Loading Kabmeet...',
  sublabel = 'Fetching live sessions and community updates.',
  slowHint,
  compact = false,
  variant = 'beacon',
  fromLabel = 'YOU',
  toLabel = 'ROOM',
  onRetry,
}: {
  label?: string;
  sublabel?: string;
  slowHint?: string | null;
  compact?: boolean;
  variant?: 'beacon' | 'prism' | 'thread';
  fromLabel?: string;
  toLabel?: string;
  onRetry?: () => void;
}) {
  const stage = useLoadingStage(true);
  const stopped = stage >= 4;
  const boxSize = compact ? 'px-5 py-10' : 'px-6 py-16';

  if (stage === 0) {
    return (
      <div
        aria-hidden="true"
        className={`rounded-xl ${compact ? 'min-h-[220px]' : 'min-h-[320px]'}`}
      />
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-border bg-surface text-center shadow-sm ${boxSize}`}
    >
      {variant === 'thread' ? (
        <div className="flex w-full justify-center text-foreground">
          <ThreadLoader fromLabel={fromLabel} toLabel={toLabel} stopped={stopped} />
        </div>
      ) : (
        <div className="relative flex items-center justify-center rounded-full bg-indaba-deep-green/10 p-3 dark:bg-night-forest/85">
          <BeaconLoader size={compact ? 'md' : 'lg'} label={label} stopped={stopped} />
        </div>
      )}

      <h2 className="mt-4 font-display text-xl font-bold uppercase tracking-wide text-foreground">
        {stopped ? 'Connection timed out' : label}
      </h2>
      {!stopped && (
        <p className="mt-1 max-w-md text-xs leading-relaxed text-muted">{sublabel}</p>
      )}
      <SlowStageNotice stage={stage} extraHint={slowHint} onRetry={onRetry} />
    </div>
  );
}

/**
 * Top thread: a thin Signal Green bar with a Sun Yellow head directly below the header
 * when moving between pages or running background requests.
 */
export function TopThread({
  active,
  slow,
}: {
  active: boolean;
  slow: boolean;
}) {
  if (!active && !slow) return null;

  return (
    <div
      aria-hidden="true"
      className={`kab-top-thread fixed left-0 right-0 top-16 z-40 h-[3px] overflow-hidden ${
        slow ? 'kab-top-thread-slow' : ''
      }`}
    >
      <div className="kab-top-thread-sweep">
        <span className="kab-top-thread-head" />
      </div>
    </div>
  );
}

export const TopNetworkBar = TopThread;
