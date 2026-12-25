import React from 'react';
import { Volume2 } from 'lucide-react';
import type { LoadingStage } from '../hooks/useLoadingStage';
import { useOptionalKabmeet } from '../context/KabmeetContext';

/*
 * Kabmeet Loading Kit moment components.
 * Each loader maps strictly to a single live-session moment using Kabmeet CSS tokens:
 *   CardShimmer / ShimmerGrid   Session card skeletons (Discover, Communities, Classes)
 *   RowShimmer / MetricShimmerGrid  Roster rows and Host telemetry skeletons
 *   PillPulseButton             Deep-green busy button preventing double clicks
 *   ThreadLoader                Entering a room or livestream (YOU -> ROOM / STREAM)
 *   SignalBars                  Strong / weak / reconnecting quality paired with text
 *   LensLoader                  Camera, microphone, or screen-share permission startup
 *   HopDots                     Quiet message-bubble loader while sending/reconnecting chat
 *   SlowStageNotice             Staged copy at 3s, 8s (Data saver offer), and 20s (Try again)
 */

/** One placeholder matching the exact proportions of SessionCard. */
export function CardShimmer({ paused = false }: { paused?: boolean }) {
  const shimmerClass = paused ? 'kab-shimmer kab-shimmer-paused' : 'kab-shimmer';

  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface"
      aria-hidden="true"
    >
      <div className={`${shimmerClass} aspect-video w-full`} />
      <div className="flex flex-1 flex-col p-5">
        <div className={`${shimmerClass} h-3 w-3/5 rounded-md`} />

        <div className="mt-3 flex items-start gap-3">
          <div className={`${shimmerClass} h-10 w-10 shrink-0 rounded-xl`} />
          <div className="flex-1 space-y-2 pt-0.5">
            <div className={`${shimmerClass} h-4 w-5/6 rounded-md`} />
            <div className={`${shimmerClass} h-4 w-2/3 rounded-md`} />
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          <div className={`${shimmerClass} h-3 w-full rounded-md`} />
          <div className={`${shimmerClass} h-3 w-4/5 rounded-md`} />
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-3.5">
          <div className="flex items-center gap-2.5">
            <div className={`${shimmerClass} h-9 w-9 shrink-0 rounded-full`} />
            <div className="space-y-1.5">
              <div className={`${shimmerClass} h-3 w-24 rounded-md`} />
              <div className={`${shimmerClass} h-2.5 w-16 rounded-md`} />
            </div>
          </div>
          <div className={`${shimmerClass} h-3 w-10 rounded-md`} />
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <div className={`${shimmerClass} h-10 flex-1 rounded-full`} />
          <div className={`${shimmerClass} h-10 w-24 rounded-full`} />
        </div>
      </div>
    </div>
  );
}

export function ShimmerGrid({
  count = 6,
  className = 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3',
  label = 'Loading',
  paused = false,
}: {
  count?: number;
  className?: string;
  label?: string;
  paused?: boolean;
}) {
  return (
    <div role="status" aria-label={label} className={className}>
      {Array.from({ length: count }, (_, i) => (
        <CardShimmer key={i} paused={paused} />
      ))}
    </div>
  );
}

/** Table or directory row shimmer for Admin, Classes attendance, and Profile lists. */
export function RowShimmer({
  rows = 4,
  label = 'Loading list',
  paused = false,
}: {
  rows?: number;
  label?: string;
  paused?: boolean;
}) {
  const shimmerClass = paused ? 'kab-shimmer kab-shimmer-paused' : 'kab-shimmer';

  return (
    <div role="status" aria-label={label} className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface p-4"
          aria-hidden="true"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className={`${shimmerClass} h-9 w-9 shrink-0 rounded-full`} />
            <div className="min-w-0 flex-1 space-y-2">
              <div className={`${shimmerClass} h-3.5 w-1/2 rounded-md`} />
              <div className={`${shimmerClass} h-3 w-1/3 rounded-md`} />
            </div>
          </div>
          <div className={`${shimmerClass} h-8 w-24 shrink-0 rounded-full`} />
        </div>
      ))}
    </div>
  );
}

/** KPI + moderation panel shimmer matching HostPanelPage. */
export function MetricShimmerGrid({
  label = 'Loading host telemetry',
  paused = false,
}: {
  label?: string;
  paused?: boolean;
}) {
  const shimmerClass = paused ? 'kab-shimmer kab-shimmer-paused' : 'kab-shimmer';

  return (
    <div role="status" aria-label={label} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="rounded-xl border border-border bg-surface p-5">
            <div className={`${shimmerClass} h-3 w-24 rounded-md`} />
            <div className={`${shimmerClass} mt-3 h-8 w-16 rounded-md`} />
            <div className={`${shimmerClass} mt-2.5 h-3 w-32 rounded-md`} />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2" aria-hidden="true">
        <div className="h-64 rounded-xl border border-border bg-surface p-5">
          <div className={`${shimmerClass} h-5 w-44 rounded-md`} />
          <div className={`${shimmerClass} mt-4 h-10 w-full rounded-xl`} />
          <div className={`${shimmerClass} mt-3 h-24 w-full rounded-xl`} />
        </div>
        <div className="h-64 rounded-xl border border-border bg-surface p-5">
          <div className={`${shimmerClass} h-5 w-48 rounded-md`} />
          <div className={`${shimmerClass} mt-4 h-14 w-full rounded-xl`} />
          <div className={`${shimmerClass} mt-3 h-14 w-full rounded-xl`} />
        </div>
      </div>
    </div>
  );
}

/** A button that blocks double clicks and shows that Kabmeet is working. */
export function PillPulseButton({
  busy,
  busyLabel,
  className = '',
  disabled,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy: boolean; busyLabel: string }) {
  return (
    <button
      {...rest}
      disabled={disabled || busy}
      aria-busy={busy}
      className={`relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap ${className} ${
        busy ? 'kab-pill-busy' : ''
      }`}
    >
      {busy && <span className="kab-ping-dot" aria-hidden="true" />}
      <span className="inline-flex items-center gap-1.5">{busy ? busyLabel : children}</span>
    </button>
  );
}

/** A yellow dot travels from YOU to the ROOM or STREAM, which lights up on arrival. */
export function ThreadLoader({
  fromLabel = 'YOU',
  toLabel = 'ROOM',
  stopped = false,
  className = '',
}: {
  fromLabel?: string;
  toLabel?: string;
  stopped?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 240 64"
      role="img"
      aria-label={`Connecting ${fromLabel.toLowerCase()} to ${toLabel.toLowerCase()}`}
      className={`h-16 w-full max-w-[280px] ${stopped ? 'kab-thread-stopped' : ''} ${className}`}
    >
      <line
        x1="34"
        y1="26"
        x2="206"
        y2="26"
        stroke="var(--indaba-deep-green)"
        strokeOpacity="0.6"
        strokeWidth="2"
        strokeDasharray="3 7"
        strokeLinecap="round"
      />
      <circle cx="20" cy="26" r="8" fill="var(--signal-green)" />
      <circle
        cx="220"
        cy="26"
        r="8"
        fill="none"
        stroke={stopped ? 'var(--amber-gold)' : 'var(--signal-green)'}
        strokeWidth="2.5"
      />
      <circle cx="220" cy="26" r="8" fill="var(--signal-green)" className="kab-thread-arrive" />
      <circle cx="30" cy="26" r="4.5" fill="var(--sun-yellow)" className="kab-thread-dot" />
      <text
        x="20"
        y="54"
        textAnchor="middle"
        fontSize="10"
        fontFamily="JetBrains Mono, monospace"
        fontWeight="600"
        letterSpacing="1.2"
        fill="currentColor"
        opacity="0.72"
      >
        {fromLabel}
      </text>
      <text
        x="220"
        y="54"
        textAnchor="middle"
        fontSize="10"
        fontFamily="JetBrains Mono, monospace"
        fontWeight="600"
        letterSpacing="1.2"
        fill="currentColor"
        opacity="0.72"
      >
        {toLabel}
      </text>
    </svg>
  );
}

export type SignalLevel = 'strong' | 'weak' | 'reconnecting';

/** Connection quality as climbing/solid bars paired with an explicit word label. */
export function SignalBars({
  level,
  label,
  stacked = false,
  className = '',
}: {
  level: SignalLevel;
  label: string;
  stacked?: boolean;
  className?: string;
}) {
  return (
    <span
      role="status"
      className={`inline-flex ${
        stacked ? 'flex-col items-center gap-0.5 leading-none' : 'items-center gap-1.5'
      } ${className}`}
    >
      <span className={`kab-bars kab-bars-${level}`} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className={stacked ? 'text-[10px] font-semibold tracking-wide' : 'font-medium'}>
        {label}
      </span>
    </span>
  );
}

/** Shown while the browser asks for camera, microphone, or screen-share permissions. */
export function LensLoader({
  label = 'Starting your camera',
  size = 'md',
}: {
  label?: string;
  size?: 'sm' | 'md';
}) {
  if (size === 'sm') {
    return (
      <span role="status" className="inline-flex items-center gap-2 text-xs font-medium text-white">
        <span className="kab-lens kab-lens-sm" aria-hidden="true">
          <span className="kab-lens-sweep" />
          <span className="kab-lens-iris" />
          <span className="kab-lens-glint" />
        </span>
        <span>{label}</span>
      </span>
    );
  }

  return (
    <div role="status" className="flex flex-col items-center gap-2.5 text-white">
      <span className="kab-lens" aria-hidden="true">
        <span className="kab-lens-sweep" />
        <span className="kab-lens-iris" />
        <span className="kab-lens-glint" />
      </span>
      <span className="text-xs font-medium text-mist/90">{label}</span>
    </div>
  );
}

/** Three dots hopping inside a small chat bubble so it never blocks video. */
export function HopDots({ label = 'Sending to chat' }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-[11px] text-muted">
      <span className="kab-hop" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>{label}</span>
    </span>
  );
}

/**
 * Staged messaging for waits powered by useLoadingStage:
 *   Stage 0 (<0.4s)   nothing
 *   Stage 1 (0.4-3s)  loader only (or optional slow-connection hint)
 *   Stage 2 (3-8s)    "Your connection is slow. Still trying."
 *   Stage 3 (8-20s)   adds interactive "Switch to audio only to use less data."
 *   Stage 4 (>20s)    stops loader and renders "We could not reach Kabmeet. Check your connection and try again." + Try again
 */
export function SlowStageNotice({
  stage,
  extraHint,
  onRetry,
}: {
  stage: LoadingStage;
  extraHint?: string | null;
  onRetry?: () => void;
}) {
  const kabmeet = useOptionalKabmeet();

  if (stage >= 4) {
    return (
      <div role="status" className="mt-4 flex flex-col items-center gap-2.5 text-center">
        <p className="max-w-sm text-xs font-medium text-foreground">
          We could not reach Kabmeet. Check your connection and try again.
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-full bg-signal-green px-5 text-xs font-semibold text-night-forest transition-transform duration-150 hover:brightness-95 active:scale-[0.98]"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  const text = stage >= 2 ? 'Your connection is slow. Still trying.' : extraHint;
  const offerAudioOnly = stage >= 3 && kabmeet;

  if (!text && !offerAudioOnly) return null;

  return (
    <div role="status" className="mt-4 flex flex-col items-center gap-2.5 text-center">
      {text && (
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-gold/50 bg-sun-yellow/20 px-3.5 py-1.5 text-[11px] font-medium text-foreground">
          <span className="h-2 w-2 shrink-0 rounded-full bg-amber-gold" aria-hidden="true" />
          <span>{text}</span>
        </div>
      )}

      {offerAudioOnly && (
        kabmeet.dataSaver ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indaba-deep-green dark:text-signal-green">
            <Volume2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Audio-only Data saver is enabled.</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={kabmeet.toggleDataSaver}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-indaba-deep-green/35 bg-indaba-deep-green/10 px-4 text-xs font-semibold text-indaba-deep-green transition-colors hover:bg-indaba-deep-green hover:text-white dark:border-signal-green/40 dark:bg-signal-green/15 dark:text-signal-green dark:hover:bg-signal-green dark:hover:text-night-forest"
          >
            <Volume2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Switch to audio only to use less data.</span>
          </button>
        )
      )}
    </div>
  );
}
