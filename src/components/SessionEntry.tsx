import React from 'react';
import { Check, DoorOpen, Lock, LogIn, ShieldCheck, UserX } from 'lucide-react';
import { useKabmeet } from '../context/KabmeetContext';
import type { KabSession, SessionEntry, SessionRealtimeState, WaitingGuest } from '../types/kabmeet';
import { SignalBars, ThreadLoader } from './KabmeetMoments';

type Emit = (event: string, payload?: Record<string, unknown>) => void;

/** What someone sees who has not been let in: sign in, ask, wait, or ask again. It opens by itself once they are in. */
export function SessionDoor({
  session,
  entry,
  state,
  connected,
  asksByItself = false,
  onAsk,
}: {
  session: KabSession;
  entry: SessionEntry;
  state: SessionRealtimeState | null;
  connected: boolean;
  /** The Room asks as soon as it opens, so it does not show the button first. */
  asksByItself?: boolean;
  onAsk: () => void;
}) {
  const { navigate } = useKabmeet();
  const host = <strong className="text-foreground">{session.hostName}</strong>;
  const title = <strong className="text-foreground">{session.title}</strong>;
  const asked = Boolean(state?.waitingRoom.length) || (asksByItself && entry === 'ask');
  const organizerHere = Boolean(state?.organizerHere);

  const view = asked
    ? {
        icon: null,
        heading: 'Waiting to be let in',
        text: organizerHere ? (
          <>
            {host} has your request for {title}. This page opens by itself once they let you in.
          </>
        ) : (
          <>
            Your request for {title} is sent, but {host} is not here yet. Keep this page open: it opens by itself once
            they let you in.
          </>
        ),
        action: null,
      }
    : entry === 'sign-in'
      ? {
          icon: <LogIn className="mx-auto h-9 w-9 text-amber-gold" strokeWidth={2} aria-hidden="true" />,
          heading: 'Sign in to ask to join',
          text: (
            <>
              {host} accepts each person who joins {title}. Sign in first, so they can see who is asking.
            </>
          ),
          action: { label: 'Sign in', onClick: () => navigate('auth') },
        }
      : entry === 'declined'
        ? {
            icon: <ShieldCheck className="mx-auto h-9 w-9 text-live-red" strokeWidth={2} aria-hidden="true" />,
            heading: 'Your request was not accepted',
            text: (
              <>
                {host} did not let you into {title}. If you think that was a mistake, you can ask again.
              </>
            ),
            action: { label: 'Ask again', onClick: onAsk },
          }
        : entry === 'removed'
          ? {
              icon: <UserX className="mx-auto h-9 w-9 text-live-red" strokeWidth={2} aria-hidden="true" />,
              heading: 'You were removed',
              text: (
                <>
                  {host} removed you from {title}. You can only come back if they let you in.
                </>
              ),
              action: { label: 'Ask to come back', onClick: onAsk },
            }
          : {
              icon: <DoorOpen className="mx-auto h-9 w-9 text-amber-gold" strokeWidth={2} aria-hidden="true" />,
              heading: 'Ask to join',
              text: (
                <>
                  {host} accepts each person who joins {title}. Send a request, and this page opens once they accept it.
                </>
              ),
              action: { label: 'Ask to join', onClick: onAsk },
            };

  return (
    <div className="mx-auto max-w-lg px-4 py-14 text-center">
      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        {entry !== 'sign-in' && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <SignalBars
              level={!connected ? 'reconnecting' : organizerHere ? 'strong' : 'weak'}
              label={!connected ? 'Connecting' : organizerHere ? 'Organizer is here' : 'Organizer is not here yet'}
            />
            {Boolean(state?.waitingCount) && (
              <span className="rounded-full bg-background px-2.5 py-1 font-mono text-[11px] text-muted">
                {state!.waitingCount} waiting
              </span>
            )}
          </div>
        )}
        {asked ? <ThreadLoader fromLabel="YOU" toLabel="HOST" className="mx-auto max-w-sm py-2" /> : view.icon}
        <div aria-live="polite">
          <h1 className="mt-4 font-display text-2xl font-bold uppercase">{view.heading}</h1>
          <p className="mt-2 text-sm text-muted">{view.text}</p>
          {session.status === 'UPCOMING' && (
            <p className="mt-2 text-sm text-muted">
              Starts{' '}
              {new Date(session.scheduledAt).toLocaleString([], {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          )}
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {view.action && (
            <button
              type="button"
              onClick={view.action.onClick}
              className="inline-flex h-11 items-center justify-center rounded-full bg-signal-green px-6 text-xs font-semibold text-night-forest transition-transform hover:brightness-95 active:scale-[0.98]"
            >
              {view.action.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('discover')}
            className="inline-flex h-11 items-center justify-center rounded-full border border-border px-5 text-xs font-medium text-foreground hover:bg-background"
          >
            Back to Discover
          </button>
        </div>
      </div>
    </div>
  );
}

/** The organizer's switch: who can come into this session. */
export function EntryChoice({ requireApproval, emit }: { requireApproval: boolean; emit: Emit }) {
  return (
    <div role="group" aria-label="Who can come in" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <span aria-hidden="true" className="inline-flex items-center gap-1 text-muted">
        <Lock className="h-3 w-3" />
        Who can come in
      </span>
      <span className="inline-flex rounded-full border border-border bg-background p-0.5">
        {[
          { required: false, label: 'Anyone' },
          { required: true, label: 'People I accept' },
        ].map(({ required, label }) => {
          const on = requireApproval === required;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={on}
              onClick={() => !on && emit('room:set_approval', { requireApproval: required })}
              className={`inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-full px-3 font-semibold ${
                on ? 'bg-signal-green text-night-forest' : 'text-muted hover:text-foreground'
              }`}
            >
              {on && <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />}
              {label}
            </button>
          );
        })}
      </span>
    </div>
  );
}

/** Everyone who asked to come in, for the organizer to answer. Shows nothing while nobody is waiting. */
export function JoinRequests({ requests, emit, className = '' }: { requests: WaitingGuest[]; emit: Emit; className?: string }) {
  if (requests.length === 0) return null;
  const firstTime = requests.filter((g) => !g.before).length;
  return (
    <section aria-label="Requests to join" className={`rounded-xl border border-sun-yellow/60 bg-surface px-4 py-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 role="status" className="font-display text-sm font-bold uppercase tracking-wide">
          {requests.length === 1 ? '1 person asks to join' : `${requests.length} people ask to join`}
        </h2>
        {firstTime > 1 && (
          <button
            type="button"
            onClick={() => emit('room:admit_all')}
            className="h-8 rounded-full border border-border px-3 text-[11px] font-semibold hover:border-signal-green"
          >
            Accept all ({firstTime})
          </button>
        )}
      </div>
      <ul className="mt-2.5 grid max-h-72 gap-2 overflow-y-auto [grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr))]">
        {requests.map((g) => (
          <li
            key={g.clientId}
            className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs"
          >
            <span className="min-w-0">
              <span className="block truncate font-medium">{g.fullName}</span>
              {g.before && (
                <span className="block text-[11px] text-muted">
                  {g.before === 'removed' ? 'You removed them earlier' : 'You declined them earlier'}
                </span>
              )}
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-label={`Accept ${g.fullName}`}
                onClick={() => emit('room:admit_guest', { clientId: g.clientId })}
                className="h-8 rounded-full bg-signal-green px-3 text-[11px] font-semibold text-night-forest"
              >
                Accept
              </button>
              <button
                type="button"
                aria-label={`Decline ${g.fullName}`}
                onClick={() => emit('room:deny_guest', { clientId: g.clientId })}
                className="h-8 rounded-full border border-live-red/50 px-3 text-[11px] font-semibold text-live-red hover:bg-live-red/10"
              >
                Decline
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
