import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Captions,
  CircleHelp,
  LayoutPanelLeft,
  MessageSquare,
  Pause,
  Play,
  Radio,
  Users,
} from 'lucide-react';
import { useKabmeet } from '../context/KabmeetContext';
import { useSessionRealtime } from '../hooks/useSessionRealtime';
import { WorkspacePanel } from '../components/WorkspacePanel';
import { KabmeetLoadingCard } from '../components/KabmeetLoader';
import { EntryChoice, JoinRequests, SessionDoor } from '../components/SessionEntry';
import { SignalBars } from '../components/KabmeetMoments';
import {
  FloatingReactionsOverlay,
  ReactionBar,
  useDoubleTapLike,
} from '../components/EmojiReactions';
import { ChatPanel } from '../components/chat/ChatPanel';
import { PollsPanel } from '../components/session/PollsPanel';
import { QuestionsPanel } from '../components/session/QuestionsPanel';
import { StreamInfo } from '../components/watch/StreamInfo';
import type { Community, KabSession } from '../types/kabmeet';

export function WatchPage() {
  const {
    activeSessionId,
    apiFetch,
    navigate,
    user,
    role,
    dataSaver,
    isSlowNetwork,
  } = useKabmeet();
  const [session, setSession] = useState<KabSession | null>(null);
  const [community, setCommunity] = useState<Community | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const {
    connected,
    queuedCount,
    sendingChat,
    accessDenied,
    askToJoin,
    clientId,
    state,
    hearts,
    emit,
    triggerReaction,
  } = useSessionRealtime(activeSessionId);

  const [rightTab, setRightTab] = useState<'chat' | 'qa' | 'polls' | 'workspace'>('chat');
  const [showCaptions, setShowCaptions] = useState(true);

  const [replayPlaying, setReplayPlaying] = useState(false);
  const [replayProgress, setReplayProgress] = useState(18);

  const isOrganizer = Boolean(
    user && session && (role === 'ADMIN' || session.hostId === user.id),
  );
  const isStaff = isOrganizer;
  const canParticipate = role !== 'VISITOR';

  const sendReaction = useCallback(
    (emoji: string, leftPercent?: number) => {
      const displayName = user?.nickname?.trim() || user?.fullName;
      triggerReaction(emoji, {
        leftPercent,
        userName: displayName,
        broadcast: canParticipate,
      });
    },
    [canParticipate, triggerReaction, user?.fullName, user?.nickname],
  );

  const { tapBursts, doubleTapHandlers } = useDoubleTapLike((xPercent) => {
    sendReaction('❤️', xPercent);
  });

  const loadSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ session: KabSession }>(`/api/sessions/${activeSessionId}`);
      setSession(res.session);
      const commRes = await apiFetch<{ community: Community }>(
        `/api/communities/${res.session.communitySlug}`,
      );
      setCommunity(commRes.community);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this session.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, activeSessionId]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  // The organizer is in the room from here too. Everyone else just watches, without a seat.
  const entry = state?.entry ?? session?.entry;
  useEffect(() => {
    if (clientId && isOrganizer) emit('room:join', { micOn: false, camOn: false });
  }, [clientId, isOrganizer, emit]);

  // Replay playback timer for REPLAY sessions
  useEffect(() => {
    if (!replayPlaying || session?.status !== 'REPLAY') return;
    const id = window.setInterval(() => {
      setReplayProgress((p) => (p >= 100 ? 0 : p + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [replayPlaying, session?.status]);

  // Automatic attendance heartbeat when watching a private class
  useEffect(() => {
    if (!session?.isPrivateClass || !user || entry !== 'in') return;
    const ping = () => {
      apiFetch(`/api/classes/${session.id}/attendance/ping`, { method: 'POST' }).catch(() => {});
    };
    ping();
    const id = window.setInterval(ping, 15_000);
    return () => window.clearInterval(id);
  }, [session?.id, session?.isPrivateClass, entry, user, apiFetch]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <KabmeetLoadingCard
          variant="thread"
          fromLabel="YOU"
          toLabel="STREAM"
          label="Tuning into livestream"
          sublabel="Synchronizing video stage, live chat, Q&A, and shared workspace."
          slowHint={
            isSlowNetwork
              ? 'Poor network detected. Turn on Data saver in the top bar for smoother low-bandwidth playback.'
              : null
          }
          onRetry={loadSession}
        />
      </div>
    );
  }

  if (error || accessDenied || !session) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-xl border border-live-red/40 bg-surface p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-live-red">
            Session unavailable
          </h1>
          <p className="mt-2 text-sm text-muted">
            {accessDenied || error || 'This session could not be found.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-11 rounded-full bg-signal-green px-6 text-xs font-semibold text-night-forest"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => navigate('discover')}
              className="h-11 rounded-full border border-border px-5 text-xs font-medium hover:bg-background"
            >
              Back to Discover
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (entry && entry !== 'in') {
    return <SessionDoor session={session} entry={entry} state={state} connected={connected} onAsk={askToJoin} />;
  }

  const viewerCount = state?.viewerCount ?? session.viewerCount;
  const waitingRoom = state?.waitingRoom ?? [];
  const latestCaption = state?.captions[state.captions.length - 1];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {isOrganizer && (
        <div className="mb-5 space-y-3">
          {!session.isPrivateClass && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3">
              <EntryChoice requireApproval={state?.requireApproval ?? session.requireApproval ?? true} emit={emit} />
            </div>
          )}
          <JoinRequests requests={waitingRoom} emit={emit} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Video Stage + Details */}
        <div className="space-y-5 lg:col-span-8">
          {/* Video Stage — double-tap anywhere for ❤️ like */}
          <div
            {...doubleTapHandlers}
            className="relative aspect-video w-full select-none overflow-hidden rounded-xl border border-border bg-night-forest shadow-md"
          >
            <img
              src={session.thumbnailUrl}
              alt={session.title}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover ${
                dataSaver ? 'opacity-35 blur-[1px]' : 'opacity-85'
              }`}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-night-forest via-night-forest/25 to-night-forest/55"
            />

            {/* Top Overlay Status */}
            <div className="absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {session.status === 'LIVE' && !state?.endedForAll ? (
                  <span className="animate-live-badge inline-flex items-center gap-1.5 rounded-full bg-live-red px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                    <Radio className="h-3.5 w-3.5" strokeWidth={2.5} />
                    <span>Live</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-night-forest/85 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-mist">
                    <Play className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Replay</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-2 rounded-full bg-night-forest/85 px-3 py-1 font-mono text-xs tabular-nums text-white">
                  <SignalBars
                    level={!connected ? 'reconnecting' : isSlowNetwork ? 'weak' : 'strong'}
                    label={!connected ? 'Reconnecting' : isSlowNetwork ? 'Weak' : 'Strong'}
                  />
                  <span aria-hidden="true" className="opacity-45">·</span>
                  <span>{viewerCount} watching</span>
                </span>
                {dataSaver && (
                  <span className="rounded-full bg-sun-yellow px-2.5 py-1 text-[11px] font-semibold text-night-forest">
                    Data saver: 360p / audio
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCaptions((p) => !p)}
                  aria-pressed={showCaptions}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium ${
                    showCaptions
                      ? 'bg-sun-yellow text-night-forest'
                      : 'bg-night-forest/75 text-white hover:bg-night-forest'
                  }`}
                >
                  <Captions className="h-4 w-4" strokeWidth={2} />
                  <span>Captions</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('room', { sessionId: session.id })}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-signal-green px-3.5 text-xs font-semibold text-night-forest"
                >
                  <Users className="h-4 w-4" strokeWidth={2} />
                  <span>Enter room</span>
                </button>
              </div>
            </div>

            {/* Floating Multi-Emoji & Double-Tap ❤️ Overlay */}
            <FloatingReactionsOverlay hearts={hearts} tapBursts={tapBursts} />

            {/* Live Captions Strip */}
            {showCaptions && latestCaption && (
              <div
                className={`pointer-events-none absolute left-4 right-4 flex justify-center ${
                  session.status === 'REPLAY' ? 'bottom-28' : 'bottom-16'
                }`}
              >
                <div className="max-w-xl rounded-lg bg-black/80 px-4 py-2 text-center text-xs text-white">
                  <span className="font-semibold text-sun-yellow">{latestCaption.speakerName}: </span>
                  <span>{latestCaption.text}</span>
                </div>
              </div>
            )}

            {/* Bottom Controls + Floating Reaction Bar inside Video Player */}
            <div
              data-no-doubletap="true"
              className="absolute bottom-3 left-4 right-4 z-30 flex flex-wrap items-center justify-between gap-2"
            >
              {session.status === 'REPLAY' ? (
                <div className="flex min-w-[200px] flex-1 items-center gap-3 rounded-full bg-night-forest/85 px-3 py-1.5 backdrop-blur-sm">
                  <button
                    type="button"
                    onClick={() => setReplayPlaying((p) => !p)}
                    aria-label={replayPlaying ? 'Pause replay' : 'Play replay'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-signal-green text-night-forest"
                  >
                    {replayPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={replayProgress}
                    onChange={(e) => setReplayProgress(Number(e.target.value))}
                    aria-label="Replay timeline"
                    className="h-1.5 flex-1 accent-signal-green"
                  />
                  <span className="font-mono text-xs tabular-nums text-mist">
                    {Math.floor((replayProgress * 45) / 60)}:
                    {String((replayProgress * 45) % 60).padStart(2, '0')} / 45:40
                  </span>
                </div>
              ) : (
                <div className="hidden items-center gap-2 rounded-full bg-night-forest/70 px-3 py-1.5 text-xs text-mist backdrop-blur-sm sm:flex">
                  <span>{session.hostName} presenting</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[11px] text-mist/75">
                    Double-tap stage for ❤️
                  </span>
                </div>
              )}

              <div className="ml-auto max-w-full">
                <ReactionBar compact collapsible onReact={(emoji) => sendReaction(emoji)} />
              </div>
            </div>
          </div>

          <StreamInfo session={session} community={community} onCommunityChange={setCommunity} />
        </div>

        {/* Right: Chat, Q&A, Polls & Workspace */}
        <aside className="flex h-[620px] flex-col overflow-hidden rounded-xl border border-border bg-surface lg:col-span-4">
          {/* Panel Tabs */}
          <div className="grid grid-cols-4 border-b border-border bg-background/60 p-1">
            {(
              [
                { key: 'chat', label: 'Chat', icon: MessageSquare },
                { key: 'qa', label: 'Q&A', icon: CircleHelp },
                { key: 'polls', label: 'Polls', icon: BarChart3 },
                { key: 'workspace', label: 'Work', icon: LayoutPanelLeft },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = rightTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setRightTab(t.key)}
                  className={`inline-flex h-10 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-signal-green text-night-forest'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-1 flex-col overflow-hidden p-3.5">
            {rightTab === 'chat' && (
              <ChatPanel
                variant="watch"
                state={state}
                connected={connected}
                queuedCount={queuedCount}
                sendingChat={sendingChat}
                emit={emit}
                isStaff={isStaff}
              />
            )}

            {rightTab === 'qa' && <QuestionsPanel state={state} emit={emit} isStaff={isStaff} />}

            {rightTab === 'polls' && <PollsPanel state={state} emit={emit} isStaff={isStaff} />}

            {rightTab === 'workspace' && state && (
              <WorkspacePanel
                workspace={state.workspace}
                canEdit={canParticipate}
                onUpdateNotes={(notes) => emit('workspace:update_notes', { notes })}
                onUpdateCode={(code, codeLanguage) =>
                  emit('workspace:update_code', { code, codeLanguage })
                }
                onAddTask={(title) => emit('workspace:add_task', { title })}
                onToggleTask={(taskId) => emit('workspace:toggle_task', { taskId })}
                onDeleteTask={(taskId) => emit('workspace:delete_task', { taskId })}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
