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
  /** They pressed "ask", so a request that got lost with the connection is sent again. An answer ends it. */
  const askedRef = useRef(false);
  const [connected, setConnected] = useState(false);
  const [queuedCount, setQueuedCount] = useState(0);
  const [sendingChat, setSendingChat] = useState(false);
  const [accessDenied, setAccessDenied] = useState<string | null>(null);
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
            // Also arrives on an open connection when someone is let in or sent out.
            const snapshot = payload.snapshot as SessionRealtimeState;
            setClientId(String(payload.clientId ?? ''));
            setState(snapshot);
            if (snapshot.entry === 'in') askedRef.current = false;
            else if (askedRef.current && snapshot.waitingRoom.length === 0) {
              ws.send(JSON.stringify({ event: 'room:join', payload: { forceRequest: true } }));
            }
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
              waitingCount: number;
              organizerHere: boolean;
            };
            setState((prev) => {
              if (!prev) return prev;
              // No sharedSlideUrl means "still the slide you have": the image is not sent again.
              const slides = new Map(prev.participants.map((p) => [p.clientId, p.sharedSlideUrl]));
              return {
                ...prev,
                ...roomPayload,
                participants: roomPayload.participants.map((p) =>
                  p.sharedSlideUrl === undefined ? { ...p, sharedSlideUrl: slides.get(p.clientId) } : p,
                ),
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
          case 'room:declined': {
            askedRef.current = false; // the page shows why: its state now says declined or removed
            break;
          }
          case 'session:refused': {
            setAccessDenied(String(payload.message ?? 'You cannot open this session.'));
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
            break;
          }
        }
      };

      ws.onclose = (ev) => {
        if (cancelled) return;
        setConnected(false);
        if (ev.code === 1008) {
          setAccessDenied((reason) => reason ?? 'You cannot open this session.');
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
      askedRef.current = false;
      wsRef.current?.close();
      wsRef.current = null;
      // The closed socket's onclose is ignored, so say it here. Pages send room:join when `connected` turns true;
      // if it stayed true while the socket was replaced (sign-in loading), the join was lost on a direct link.
      setConnected(false);
      // What we have belongs to the other session, or to the person who was signed in before.
      setClientId(null);
      setState(null);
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

  /** Ask the organizer to come in, also after an earlier "no". */
  const askToJoin = useCallback(() => {
    askedRef.current = true;
    emit('room:join', { forceRequest: true });
  }, [emit]);
  const setSignalHandler = useCallback((handler: ((msg: RtcSignalMessage) => void) | null) => {
    signalHandlerRef.current = handler;
    if (handler) earlySignalsRef.current.splice(0).forEach(handler);
  }, []);

  return {
    connected,
    queuedCount,
    sendingChat,
    accessDenied,
    askToJoin,
    setSignalHandler,
    clientId,
    state,
    hearts,
    emit,
    triggerReaction,
  };
}
