import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CaptionLine,
  ChatMessage,
  LivePoll,
  QaQuestion,
  RoomParticipant,
  SessionRealtimeState,
  SessionWorkspace,
  WaitingGuest,
} from '../types/kabmeet';
import { allowBurst, MAX_FLOATING } from '../shared/reactions';
import { useKabmeet } from '../context/KabmeetContext';

const MAX_EARLY_SIGNALS = 500;

export interface FloatingHeart {
  id: string;
  emoji: string;
  leftPercent: number;
  userName?: string;
  /** A drawn sticker instead of an emoji. */
  sticker?: { id: string; label: string };
}

export interface RtcSignalMessage {
  fromClientId: string;
  fromUserId: string;
  description?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  trackKinds?: Record<string, 'camera' | 'screen'>;
}

/** `monitor: true` is for the Host Panel: it joins to moderate, so it never counts as a viewer or earns engagement. */
export function useSessionRealtime(sessionId: string, options: { monitor?: boolean } = {}) {
  const monitor = Boolean(options.monitor);
  // Sign-in travels as the httpOnly cookie on the websocket handshake; `signedIn` only tells us to reconnect when it changes.
  const { signedIn, pushToast, dataSaver } = useKabmeet();
  const dataSaverRef = useRef(dataSaver);
  dataSaverRef.current = dataSaver;
  const burstStamps = useRef<number[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const pendingQueueRef = useRef<Array<{ event: string; payload: Record<string, unknown> }>>([]);
  const sendingTimerRef = useRef<number | null>(null);
  const signalHandlerRef = useRef<((msg: RtcSignalMessage) => void) | null>(null);
  /** Video signals that arrive before the room's video is ready. Dropping them left that pair of people without video. */
  const earlySignalsRef = useRef<RtcSignalMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const [queuedCount, setQueuedCount] = useState(0);
  const [sendingChat, setSendingChat] = useState(false);
  const [accessDenied, setAccessDenied] = useState<string | null>(null);
  const [declinedMessage, setDeclinedMessage] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [state, setState] = useState<SessionRealtimeState | null>(null);
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    let reconnectTimer: number | undefined;

    const connect = () => {
      if (cancelled) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const params = new URLSearchParams({ sessionId });
      if (monitor) params.set('monitor', '1');
      const url = `${protocol}//${window.location.host}/ws?${params.toString()}`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        setConnected(true);
        setAccessDenied(null);
        const queued = pendingQueueRef.current.splice(0);
        if (queued.length > 0) {
          setQueuedCount(0);
          queued.forEach((item) => {
            ws.send(JSON.stringify(item));
          });
        }
      };

      ws.onmessage = (evt) => {
        if (cancelled) return;
        let msg: { event?: string; payload?: unknown };
        try {
          msg = JSON.parse(evt.data as string) as { event?: string; payload?: unknown };
        } catch {
          return;
        }
        const payload = msg.payload as Record<string, unknown>;

        switch (msg.event) {
          case 'session:init': {
            setClientId(String(payload.clientId ?? ''));
            setDeclinedMessage(null);
            setState(payload.snapshot as SessionRealtimeState);
            break;
          }
          case 'presence:update': {
            setState((prev) =>
              prev
                ? {
                    ...prev,
                    viewerCount: Number(payload.viewerCount ?? prev.viewerCount),
                    peakViewers: Number(payload.peakViewers ?? prev.peakViewers),
                  }
                : prev,
            );
            break;
          }
          case 'chat:message': {
            const incoming = payload as unknown as ChatMessage;
            setSendingChat(false);
            if (sendingTimerRef.current) {
              window.clearTimeout(sendingTimerRef.current);
              sendingTimerRef.current = null;
            }
            setState((prev) => {
              if (!prev) return prev;
              if (prev.messages.some((m) => m.id === incoming.id)) return prev;
              return { ...prev, messages: [...prev.messages, incoming] };
            });
            // A sticker also floats up like a reaction (decorative, so not when Data Saver is on).
            if (incoming.stickerId && !dataSaverRef.current) {
              const floatId = `stk-${incoming.id}`;
              setHearts((prev) => [
                ...prev.slice(-(MAX_FLOATING - 1)),
                {
                  id: floatId,
                  emoji: '',
                  leftPercent: 40 + Math.floor(Math.random() * 40),
                  userName: incoming.userName,
                  sticker: { id: incoming.stickerId!, label: incoming.text },
                },
              ]);
              window.setTimeout(() => setHearts((prev) => prev.filter((h) => h.id !== floatId)), 2300);
            }
            break;
          }
          case 'chat:upvoted': {
            const id = String(payload.messageId ?? '');
            const upvotes = Number(payload.upvotes ?? 0);
            setState((prev) =>
              prev
                ? {
                    ...prev,
                    messages: prev.messages.map((m) => (m.id === id ? { ...m, upvotes } : m)),
                  }
                : prev,
            );
            break;
          }
          case 'chat:deleted': {
            const id = String(payload.messageId ?? '');
            setState((prev) =>
              prev
                ? {
                    ...prev,
                    messages: prev.messages.filter((m) => m.id !== id),
                    pinnedMessageId: prev.pinnedMessageId === id ? null : prev.pinnedMessageId,
                  }
                : prev,
            );
            break;
          }
          case 'moderation:update': {
            const mod = payload as {
              chatLocked: boolean;
              slowModeSeconds: number;
              blockedWords: string[];
              pinnedMessageId: string | null;
            };
            setState((prev) =>
              prev
                ? {
                    ...prev,
                    chatLocked: mod.chatLocked,
                    slowModeSeconds: mod.slowModeSeconds,
                    blockedWords: mod.blockedWords,
                    pinnedMessageId: mod.pinnedMessageId,
                    messages: prev.messages.map((m) => ({
                      ...m,
                      pinned: m.id === mod.pinnedMessageId,
                    })),
                  }
                : prev,
            );
            break;
          }
          case 'reaction:heart': {
            const heartId = String(payload.id ?? `${Date.now()}-${Math.random()}`);
            const emoji = typeof payload.emoji === 'string' && payload.emoji ? payload.emoji : '❤️';
            const leftPercent =
              typeof payload.leftPercent === 'number' && Number.isFinite(payload.leftPercent)
                ? payload.leftPercent
                : 58 + Math.floor(Math.random() * 34);
            const userName = typeof payload.userName === 'string' ? payload.userName : undefined;
            setHearts((prev) => {
              if (prev.some((h) => h.id === heartId)) return prev;
              return [...prev.slice(-(MAX_FLOATING - 1)), { id: heartId, emoji, leftPercent, userName }];
            });
            window.setTimeout(() => {
              setHearts((prev) => prev.filter((h) => h.id !== heartId));
            }, 1900);
            break;
          }
          case 'qa:updated': {
            const questions = payload as unknown as QaQuestion[];
            setState((prev) => (prev ? { ...prev, questions } : prev));
            break;
          }
          case 'polls:updated': {
            const polls = payload as unknown as LivePoll[];
            setState((prev) => (prev ? { ...prev, polls } : prev));
            break;
          }
          case 'room:state': {
            const roomPayload = payload as unknown as {
              participants: RoomParticipant[];
              waitingRoom: WaitingGuest[];
            };
            setState((prev) => {
              if (!prev) return prev;
              // No sharedSlideUrl means "still the slide you have": the image is not sent again.
              const slides = new Map(prev.participants.map((p) => [p.clientId, p.sharedSlideUrl]));
              return {
                ...prev,
                participants: roomPayload.participants.map((p) =>
                  p.sharedSlideUrl === undefined ? { ...p, sharedSlideUrl: slides.get(p.clientId) } : p,
                ),
                waitingRoom: roomPayload.waitingRoom,
              };
            });
            break;
          }
          case 'room:peer': {
            const { clientId: peerId, change } = payload as unknown as {
              clientId: string;
              change: Partial<RoomParticipant>;
            };
            setState((prev) =>
              prev
                ? {
                    ...prev,
                    participants: prev.participants.map((p) => (p.clientId === peerId ? { ...p, ...change } : p)),
                  }
                : prev,
            );
            break;
          }
          case 'room:admitted': {
            setDeclinedMessage(null);
            break;
          }
          case 'room:declined': {
            setDeclinedMessage(
              String(payload.message ?? 'The organizer declined your request to enter this session.'),
            );
            break;
          }
          case 'room:approval_updated': {
            const nextRequireApproval = Boolean(payload.requireApproval);
            setState((prev) =>
              prev ? { ...prev, requireApproval: nextRequireApproval } : prev,
            );
            break;
          }
          case 'room:ended': {
            setState((prev) => (prev ? { ...prev, endedForAll: true } : prev));
            pushToast('This session was ended by the host.', 'info');
            break;
          }
          case 'workspace:updated': {
            const workspace = payload as unknown as SessionWorkspace;
            setState((prev) => (prev ? { ...prev, workspace } : prev));
            break;
          }
          case 'captions:line': {
            const line = payload as unknown as CaptionLine;
            setState((prev) =>
              prev
                ? {
                    ...prev,
                    captions: prev.captions.some((c) => c.id === line.id)
                      ? prev.captions
                      : [...prev.captions.slice(-49), line],
                  }
                : prev,
            );
            break;
          }
          case 'rtc:signal': {
            const signal = payload as unknown as RtcSignalMessage;
            if (signalHandlerRef.current) signalHandlerRef.current(signal);
            else if (earlySignalsRef.current.length < MAX_EARLY_SIGNALS) earlySignalsRef.current.push(signal);
            break;
          }
          case 'notification:new': {
            window.dispatchEvent(new Event('kabmeet:notification'));
            break;
          }
          case 'engagement:award': {
            const badges = (payload.badges as Array<{ emoji: string; name: string }> | undefined) ?? [];
            for (const b of badges) pushToast(`${b.emoji} New badge: ${b.name}`, 'success');
            const weeks = Number(payload.streakWeeks ?? 0);
            if (weeks >= 2) pushToast(`🔥 ${weeks} weeks in a row. Keep it going!`, 'success');
            break;
          }
          case 'error': {
            const errMsg = String(payload.message ?? 'Action not permitted.');
            setSendingChat(false);
            pushToast(errMsg, 'error');
            if (errMsg.toLowerCase().includes('permission')) {
              setAccessDenied(errMsg);
            }
            break;
          }
        }
      };

      ws.onclose = (ev) => {
        if (cancelled) return;
        setConnected(false);
        if (ev.code === 1008) {
          setAccessDenied('You do not have permission to access this private session.');
          return;
        }
        reconnectTimer = window.setTimeout(connect, 2000);
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (sendingTimerRef.current) window.clearTimeout(sendingTimerRef.current);
      pendingQueueRef.current = [];
      earlySignalsRef.current = [];
      wsRef.current?.close();
      wsRef.current = null;
      // The closed socket's onclose is ignored, so say it here. Pages send room:join when `connected` turns true;
      // if it stayed true while the socket was replaced (sign-in loading), the join was lost on a direct link.
      setConnected(false);
    };
  }, [sessionId, signedIn, pushToast, monitor]);

  const emit = useCallback((event: string, payload: Record<string, unknown> = {}) => {
    const ws = wsRef.current;
    if (event === 'chat:send') {
      setSendingChat(true);
      if (sendingTimerRef.current) window.clearTimeout(sendingTimerRef.current);
      sendingTimerRef.current = window.setTimeout(() => setSendingChat(false), 650);
    }

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ event, payload }));
      return;
    }

    if (event === 'chat:send' || event === 'qa:ask' || event === 'poll:vote') {
      pendingQueueRef.current.push({ event, payload });
      setQueuedCount(pendingQueueRef.current.length);
    }
  }, []);

  const triggerReaction = useCallback(
    (emoji: string, options?: { leftPercent?: number; userName?: string; broadcast?: boolean }) => {
      // Same limit as the server (about 5 a second), so a held-down button cannot flood the screen.
      if (!allowBurst(burstStamps.current, Date.now())) return;
      const heartId = `rxn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const leftPercent =
        typeof options?.leftPercent === 'number' && Number.isFinite(options.leftPercent)
          ? Math.max(8, Math.min(92, Math.round(options.leftPercent)))
          : 54 + Math.floor(Math.random() * 36);

      setHearts((prev) => [
        ...prev.slice(-(MAX_FLOATING - 1)),
        { id: heartId, emoji, leftPercent, userName: options?.userName },
      ]);
      window.setTimeout(() => {
        setHearts((prev) => prev.filter((h) => h.id !== heartId));
      }, 1900);

      if (options?.broadcast !== false) {
        emit('reaction:heart', { id: heartId, emoji, leftPercent });
      }
    },
    [emit],
  );

  const clearDeclined = useCallback(() => setDeclinedMessage(null), []);
  const setSignalHandler = useCallback((handler: ((msg: RtcSignalMessage) => void) | null) => {
    signalHandlerRef.current = handler;
    if (handler) earlySignalsRef.current.splice(0).forEach(handler);
  }, []);

  return {
    connected,
    queuedCount,
    sendingChat,
    accessDenied,
    declinedMessage,
    clearDeclined,
    setSignalHandler,
    clientId,
    state,
    hearts,
    emit,
    triggerReaction,
  };
}
