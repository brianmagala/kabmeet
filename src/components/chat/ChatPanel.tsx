import React, { useMemo, useState } from 'react';
import { Pin, Send, Sticker, ThumbsUp, Trash2 } from 'lucide-react';
import { useKabmeet } from '../../context/KabmeetContext';
import { STICKERS, getSticker, stickerUrl } from '../../shared/stickers';
import type { SessionRealtimeState, UserRole } from '../../types/kabmeet';
import { Emoji } from '../Emoji';
import { HopDots } from '../KabmeetMoments';

function roleBadgeStyle(role: UserRole): string {
  switch (role) {
    case 'HOST':
    case 'LECTURER':
      return 'bg-kab-blue text-white';
    case 'MODERATOR':
    case 'ADMIN':
      return 'bg-amber-gold text-night-forest';
    case 'SPEAKER':
      return 'bg-sun-yellow text-night-forest';
    default:
      return 'bg-white/10 text-mist';
  }
}

export interface ChatPanelProps {
  state: SessionRealtimeState | null;
  connected: boolean;
  /** Messages typed while offline, sent when the connection is back. */
  queuedCount: number;
  sendingChat: boolean;
  emit: (event: string, payload?: Record<string, unknown>) => void;
  /** The organizer of this session: may pin and delete, and is not stopped by a locked chat. */
  isStaff: boolean;
  /** 'watch' beside a player, 'room' in the side panel of a room. */
  variant: 'watch' | 'room';
}

/** The whole chat of a session: messages, stickers and the box to write in. Fills the height it is given. */
export function ChatPanel({ state, connected, queuedCount, sendingChat, emit, isStaff, variant }: ChatPanelProps) {
  const { role, navigate, pushToast } = useKabmeet();
  const [chatMode, setChatMode] = useState<'live' | 'top'>('live');
  const [chatInput, setChatInput] = useState('');
  const [stickerTrayOpen, setStickerTrayOpen] = useState(false);
  const canParticipate = role !== 'VISITOR';

  const displayedMessages = useMemo(() => {
    const list = state?.messages ?? [];
    if (chatMode === 'top') {
      return [...list].sort(
        (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.upvotes - a.upvotes,
      );
    }
    return list;
  }, [state?.messages, chatMode]);

  const pinnedMessage = useMemo(() => {
    if (!state?.pinnedMessageId) return null;
    return state.messages.find((m) => m.id === state.pinnedMessageId) ?? null;
  }, [state?.messages, state?.pinnedMessageId]);

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canParticipate) {
      pushToast('Sign in to send chat messages.', 'info');
      navigate('auth');
      return;
    }
    if (!chatInput.trim()) return;
    emit('chat:send', { text: chatInput.trim() });
    setChatInput('');
  };

  const handleSendSticker = (stickerId: string) => {
    if (!canParticipate) {
      pushToast('Sign in to send stickers.', 'info');
      navigate('auth');
      return;
    }
    emit('chat:send', { stickerId });
    setStickerTrayOpen(false);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-variant={variant}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-border p-0.5">
          <button
            type="button"
            onClick={() => setChatMode('live')}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
              chatMode === 'live'
                ? 'bg-indaba-deep-green text-white'
                : 'text-muted'
            }`}
          >
            Live chat
          </button>
          <button
            type="button"
            onClick={() => setChatMode('top')}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
              chatMode === 'top'
                ? 'bg-indaba-deep-green text-white'
                : 'text-muted'
            }`}
          >
            Top chat
          </button>
        </div>
        {state && state.slowModeSeconds > 0 && (
          <span className="text-[11px] font-medium text-amber-gold">
            Slow mode: {state.slowModeSeconds}s
          </span>
        )}
      </div>

      {/* Pinned Message Banner in Sun Yellow */}
      {pinnedMessage && (
        <div className="mb-2.5 rounded-xl bg-sun-yellow px-3 py-2 text-xs text-night-forest">
          <div className="flex items-center gap-1.5 font-semibold">
            <Pin className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Pinned · {pinnedMessage.userName}</span>
          </div>
          <p className="mt-0.5 leading-snug">{pinnedMessage.text}</p>
        </div>
      )}

      {/* Messages Feed */}
      <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
        {displayedMessages.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted">
            Be the first to say hello <Emoji symbol="👋" label="Waving hand" />
          </p>
        ) : (
          displayedMessages.map((msg) => (
            <div
              key={msg.id}
              className="group rounded-xl border border-border/70 bg-background/70 px-3 py-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-foreground">{msg.userName}</span>
                  {msg.userRole !== 'MEMBER' && (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${roleBadgeStyle(
                        msg.userRole,
                      )}`}
                    >
                      {msg.userRole}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => emit('chat:upvote', { messageId: msg.id })}
                    aria-label="Upvote message"
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted hover:text-foreground"
                  >
                    <ThumbsUp className="h-3 w-3" />
                    <span className="font-mono tabular-nums">{msg.upvotes}</span>
                  </button>
                  {isStaff && (
                    <>
                      <button
                        type="button"
                        onClick={() => emit('chat:pin', { messageId: msg.id })}
                        aria-label="Pin message"
                        className="rounded p-1 text-muted hover:text-sun-yellow"
                      >
                        <Pin className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => emit('chat:delete', { messageId: msg.id })}
                        aria-label="Delete message"
                        className="rounded p-1 text-muted hover:text-live-red"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {msg.stickerId && getSticker(msg.stickerId) ? (
                <img
                  src={stickerUrl(msg.stickerId)}
                  alt={`Sticker: ${msg.text}`}
                  width={96}
                  height={96}
                  loading="lazy"
                  className="mt-1.5 h-24 w-24"
                />
              ) : (
                <p className="mt-1 leading-relaxed text-foreground/90">{msg.text}</p>
              )}
            </div>
          ))
        )}
      </div>

      {/* Sticker Tray */}
      {stickerTrayOpen && (
        <div
          role="group"
          aria-label="Stickers"
          className="mt-2 grid max-h-64 shrink-0 grid-cols-3 gap-1.5 overflow-y-auto overscroll-contain rounded-xl border border-border bg-background p-2 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4"
        >
          {STICKERS.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => handleSendSticker(st.id)}
              title={st.label}
              aria-label={`Send sticker: ${st.label}`}
              className="rounded-xl p-0.5 transition-transform duration-150 active:scale-95 [@media(hover:hover)]:hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-kab-blue"
            >
              <img
                src={stickerUrl(st.id)}
                alt=""
                width={72}
                height={72}
                loading="lazy"
                className="mx-auto h-[72px] w-[72px]"
              />
            </button>
          ))}
        </div>
      )}

      {/* Chat Composer */}
      {(!connected || sendingChat || queuedCount > 0) && (
        <div className="mt-2.5">
          <HopDots
            label={
              !connected
                ? queuedCount > 0
                  ? `You are offline. ${queuedCount} message${queuedCount > 1 ? 's' : ''} will send when you are back.`
                  : 'Connecting to chat. Messages will send when you are back.'
                : 'Sending to chat'
            }
          />
        </div>
      )}
      <form onSubmit={handleSendChat} className="mt-2.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setStickerTrayOpen((p) => !p)}
          aria-label="Open sticker tray"
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
            stickerTrayOpen
              ? 'border-sun-yellow bg-sun-yellow text-night-forest'
              : 'border-border text-muted hover:text-foreground'
          }`}
        >
          <Sticker className="h-4 w-4" strokeWidth={2} />
        </button>
        <input
          type="text"
          disabled={Boolean(state?.chatLocked && !isStaff)}
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder={
            state?.chatLocked && !isStaff
              ? 'Chat locked by host'
              : canParticipate
                ? 'Say something...'
                : 'Sign in to chat'
          }
          className="h-10 min-w-0 flex-1 rounded-full border border-border bg-background px-3.5 text-xs text-foreground"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-signal-green text-night-forest"
        >
          <Send className="h-4 w-4" strokeWidth={2} />
        </button>
      </form>
    </div>
  );
}
