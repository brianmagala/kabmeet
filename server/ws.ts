import { randomUUID } from 'node:crypto';
import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { canOpenSession, entryFor, forgetDeclined, isSessionOrganizer, recordDecision, refusalMessage } from './access';
import { hashToken, isStaffOrHost } from './auth';
import {
  presenceEnter,
  presenceLeave,
  recordChat,
  recordPollVote,
  recordQuestion,
  recordReaction,
  setAwardNotifier,
  startPresenceCheckpoint,
} from './engagement';
import { notifyAward, notifyHandApproved, notifyJoinRequest, setNotificationListener } from './notifications';
import { isSameOrigin, sessionTokenFromCookies } from './session-cookie';
import { store, type EntryLists, type StoredUser } from './store';
import { getVideoProvider, type PublishRights } from './video';
import { allowBurst, isAllowedReaction } from '../src/shared/reactions';
import { getSticker } from '../src/shared/stickers';
import type {
  KabSession,
  RoomParticipant,
  SessionEntry,
  SessionRealtimeState,
  UserRole,
  WaitingGuest,
} from '../src/types/kabmeet';

interface ClientMeta {
  ws: WebSocket;
  clientId: string;
  sessionId: string;
  user: StoredUser | null;
  /** Where this person stands with the session. Only 'in' hears and does what happens inside it. */
  entry: SessionEntry;
  lastChatAt: number;
  /** Times of this person's recent reactions and stickers, for the per-second limit. */
  bursts: number[];
  /** Who engagement counts this connection under: null for a visitor, undefined while it is not counted at all. */
  presenceUserId: string | null | undefined;
  monitor: boolean;
}

const roomParticipants = new Map<string, Map<string, RoomParticipant>>();
const waitingRooms = new Map<string, Map<string, WaitingGuest>>();
const sessionClients = new Map<string, Set<ClientMeta>>();

function getSessionUsers(sessionId: string): Set<ClientMeta> {
  let set = sessionClients.get(sessionId);
  if (!set) {
    set = new Set();
    sessionClients.set(sessionId, set);
  }
  return set;
}

function findSession(sessionId: string): KabSession | undefined {
  return store.state.sessions.find((s) => s.id === sessionId);
}

/** Someone who really sees the session: not the Host Panel, and not a person at the door. */
function isWatching(client: ClientMeta): boolean {
  return !client.monitor && client.entry === 'in';
}

/** How many people are watching a session right now. */
export function getLiveViewerCount(sessionId: string): number {
  let n = 0;
  for (const c of sessionClients.get(sessionId) ?? []) if (isWatching(c)) n++;
  return n;
}

/** Keep engagement's count on the person who is really watching, also after a sign-in or an organizer's decision. */
function syncPresence(client: ClientMeta, gone = false): void {
  const next = !gone && isWatching(client) ? (client.user?.id ?? null) : undefined;
  if (next === client.presenceUserId) return;
  const viewers = getLiveViewerCount(client.sessionId);
  if (client.presenceUserId !== undefined) presenceLeave(client.sessionId, client.presenceUserId, viewers);
  if (next !== undefined) presenceEnter(client.sessionId, next, viewers);
  client.presenceUserId = next;
}

function getRoomParticipants(sessionId: string): Map<string, RoomParticipant> {
  let map = roomParticipants.get(sessionId);
  if (!map) {
    map = new Map();
    roomParticipants.set(sessionId, map);
  }
  return map;
}

function getWaitingMap(sessionId: string): Map<string, WaitingGuest> {
  let map = waitingRooms.get(sessionId);
  if (!map) {
    map = new Map();
    waitingRooms.set(sessionId, map);
  }
  return map;
}

export type RoomSeat =
  | { state: 'waiting' }
  | { state: 'admitted'; isSpeaker: boolean; mutedByHost: boolean };

/** Where this person stands in the room right now. Null means they have not joined. */
export function getRoomSeat(sessionId: string, userId: string): RoomSeat | null {
  const seats = Array.from(getRoomParticipants(sessionId).values()).filter((p) => p.userId === userId);
  if (seats.length > 0) {
    return {
      state: 'admitted',
      isSpeaker: seats.some((p) => p.isSpeaker),
      mutedByHost: seats.some((p) => p.mutedByHost),
    };
  }
  const waiting = Array.from(getWaitingMap(sessionId).values()).some((g) => g.userId === userId);
  return waiting ? { state: 'waiting' } : null;
}

/** What this person may send to the video room, worked out from their seat. */
function publishRightsFor(sessionId: string, userId: string): PublishRights {
  const seat = getRoomSeat(sessionId, userId);
  if (!seat || seat.state !== 'admitted') return { canPublish: false, canUseMicrophone: false };
  return { canPublish: seat.isSpeaker, canUseMicrophone: !seat.mutedByHost };
}

/** Tell the media server what this person may now do. Runs in the background. */
function syncVideoRights(sessionId: string, userId: string): void {
  void getVideoProvider().updateRights(sessionId, userId, publishRightsFor(sessionId, userId));
}

function send(client: ClientMeta, event: string, payload: unknown): void {
  if (client.ws.readyState === WebSocket.OPEN) client.ws.send(JSON.stringify({ event, payload }));
}

function isOrganizerClient(client: ClientMeta): boolean {
  return client.user !== null && isSessionOrganizer(client.user, findSession(client.sessionId));
}

/** Is someone who can accept requests connected, in the session or on the Host Panel? */
function organizerHere(sessionId: string): boolean {
  return [...(sessionClients.get(sessionId) ?? [])].some(isOrganizerClient);
}

/** Everyone who asked to come in and has no answer yet. Someone with two tabs open is one request. */
function waitingList(sessionId: string): WaitingGuest[] {
  const people = new Map<string, WaitingGuest>();
  for (const guest of getWaitingMap(sessionId).values()) {
    if (!people.has(guest.userId)) people.set(guest.userId, guest);
  }
  return [...people.values()];
}

/** Everything a page needs to draw the session. Someone at the door gets the door, not what is behind it. */
function snapshotFor(client: ClientMeta): SessionRealtimeState {
  const { sessionId } = client;
  const { messages, questions, polls, captions } = store.state;
  const mod = store.getModeration(sessionId);
  const inside = client.entry === 'in';
  const waiting = waitingList(sessionId);
  return {
    sessionId,
    entry: client.entry,
    organizerHere: organizerHere(sessionId),
    waitingCount: waiting.length,
    viewerCount: getLiveViewerCount(sessionId),
    peakViewers: mod.peakViewers,
    chatLocked: mod.chatLocked,
    slowModeSeconds: mod.slowModeSeconds,
    blockedWords: inside ? mod.blockedWords : [],
    endedForAll: mod.endedForAll,
    requireApproval: findSession(sessionId)?.requireApproval !== false,
    pinnedMessageId: inside ? mod.pinnedMessageId : null,
    messages: (inside && messages[sessionId]) || [],
    questions: (inside && questions[sessionId]) || [],
    polls: (inside && polls[sessionId]) || [],
    workspace: inside ? store.getWorkspace(sessionId) : { notes: '', codeLanguage: 'python', code: '', tasks: [] },
    captions: (inside && captions[sessionId]) || [],
    participants: inside ? Array.from(getRoomParticipants(sessionId).values()) : [],
    waitingRoom: isOrganizerClient(client) ? waiting : inside ? [] : ownRequest(client, waiting),
  };
}

function ownRequest(client: ClientMeta, waiting: WaitingGuest[]): WaitingGuest[] {
  return waiting.filter((g) => g.userId === client.user?.id);
}

/** Also sent again on an open connection when someone is let in or sent out: the page then changes without a reload. */
function sendSnapshot(client: ClientMeta): void {
  send(client, 'session:init', { clientId: client.clientId, snapshot: snapshotFor(client) });
}

/** What someone at the door hears as well. Nothing here tells who is inside or what they write. */
const DOOR_EVENTS = new Set(['presence:update', 'session:status', 'room:approval_updated', 'room:ended']);

export function broadcastToSession(sessionId: string, event: string, payload: unknown): void {
  const packet = JSON.stringify({ event, payload });
  for (const client of sessionClients.get(sessionId) ?? []) {
    if (client.ws.readyState !== WebSocket.OPEN) continue;
    if (client.entry === 'in' || DOOR_EVENTS.has(event)) client.ws.send(packet);
  }
}

/** Save how many people are watching, and the most there have been, and tell every page. */
function shareViewerCount(sessionId: string): void {
  const session = findSession(sessionId);
  const mod = store.getModeration(sessionId);
  const viewerCount = getLiveViewerCount(sessionId);
  if (session) session.viewerCount = viewerCount;
  if (viewerCount > mod.peakViewers) {
    mod.peakViewers = viewerCount;
    if (session) session.peakViewers = Math.max(session.peakViewers, viewerCount);
  }
  store.save();
  broadcastToSession(sessionId, 'presence:update', { viewerCount, peakViewers: mod.peakViewers });
}

/**
 * Who is in the room and who is waiting, after someone joins or leaves or the host decides something.
 * Only the organizer sees who is waiting. Someone at the door sees their own request and nobody inside.
 * A slide is an image of up to 550 KB, so it is not sent again here: a person who is sharing one has no
 * `sharedSlideUrl`, and browsers keep the slide they got from session:init or room:peer. Null means not sharing.
 */
function broadcastRoomState(sessionId: string): void {
  if (comingAndGoing.has(sessionId)) comingAndGoing.set(sessionId, false); // this list has everyone who just came or left
  const waiting = waitingList(sessionId);
  const door = { organizerHere: organizerHere(sessionId), waitingCount: waiting.length, participants: [] };
  const participants = Array.from(getRoomParticipants(sessionId).values(), (p) => ({
    ...p,
    sharedSlideUrl: p.sharedSlideUrl ? undefined : null,
  }));
  const packet = (waitingRoom: WaitingGuest[]) =>
    JSON.stringify({ event: 'room:state', payload: { ...door, participants, waitingRoom } });
  const forOrganizer = packet(waiting);
  const forInside = packet([]);
  for (const client of sessionClients.get(sessionId) ?? []) {
    if (client.entry !== 'in') send(client, 'room:state', { ...door, waitingRoom: ownRequest(client, waiting) });
    else if (client.ws.readyState === WebSocket.OPEN) client.ws.send(isOrganizerClient(client) ? forOrganizer : forInside);
  }
}

const ARRIVALS_GAP_MS = 100;
/** Sessions whose list went out less than ARRIVALS_GAP_MS ago, and whether someone came or left since then. */
const comingAndGoing = new Map<string, boolean>();

/**
 * Someone came, left or asks to come in: tell everyone at once, and then at most ten times a second. When a class
 * of 100 arrives together, or comes back after a Wi-Fi drop, each of them gets a few lists instead of a hundred.
 */
function broadcastComingAndGoing(sessionId: string): void {
  if (comingAndGoing.has(sessionId)) {
    comingAndGoing.set(sessionId, true);
    return;
  }
  comingAndGoing.set(sessionId, false);
  setTimeout(() => {
    const more = comingAndGoing.get(sessionId);
    comingAndGoing.delete(sessionId);
    if (more) broadcastComingAndGoing(sessionId);
  }, ARRIVALS_GAP_MS).unref();
  broadcastRoomState(sessionId);
}

/**
 * One person's own change: talking, microphone, camera, raised hand or slide. These happen all the time, and
 * sending the whole list for each one used more data in a room of 100 than the video did.
 */
function broadcastRoomPeer(sessionId: string, clientId: string, change: Partial<RoomParticipant>): void {
  // The list has no slides in it, so everyone must know the person before their slide arrives.
  if (change.sharedSlideUrl && comingAndGoing.get(sessionId)) broadcastRoomState(sessionId);
  broadcastToSession(sessionId, 'room:peer', { clientId, change });
}

/** Put someone who is in on the list of people in the room. False when they already had a seat, which stays as it is. */
function takeSeat(client: ClientMeta, media: { micOn?: unknown; camOn?: unknown } = {}): boolean {
  const { sessionId, clientId, user } = client;
  getWaitingMap(sessionId).delete(clientId);
  const participants = getRoomParticipants(sessionId);
  if (!user || participants.has(clientId)) return false;
  const isSpeaker = isSessionOrganizer(user, findSession(sessionId));
  participants.set(clientId, {
    clientId,
    userId: user.id,
    fullName: user.nickname?.trim() || user.fullName,
    role: user.role,
    micOn: Boolean(media.micOn) && isSpeaker,
    camOn: Boolean(media.camOn) && isSpeaker,
    screenSharing: false,
    isSpeaker,
    handRaised: false,
    mutedByHost: false,
    speaking: false,
  });
  // A returning person may still be connected to the media server with old rights.
  syncVideoRights(sessionId, user.id);
  return true;
}

/** Take someone off the list, and out of the video room when this was their last seat. */
function leaveSeat({ sessionId, clientId }: ClientMeta): void {
  const participants = getRoomParticipants(sessionId);
  const seat = participants.get(clientId);
  if (!seat) return;
  participants.delete(clientId);
  if (![...participants.values()].some((p) => p.userId === seat.userId)) {
    void getVideoProvider().removeParticipant(sessionId, seat.userId);
  }
}

/** Close the connection, with words the page can show. The browser does not try again after code 1008. */
function refuse(ws: WebSocket, message: string): void {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ event: 'session:refused', payload: { message } }));
  ws.close(1008, 'Unauthorized');
}

/** Work out again where someone stands, and let their page follow. The caller tells the others. */
function updateEntry(client: ClientMeta): void {
  const session = findSession(client.sessionId);
  if (!session) return;
  const next = entryFor(session, client.user);
  if (next === client.entry) return;
  client.entry = next;
  if (next !== 'in') leaveSeat(client);
  else if (getWaitingMap(client.sessionId).has(client.clientId)) takeSeat(client);
  syncPresence(client);
  if (canOpenSession(session, client.user)) sendSnapshot(client);
  else refuse(client.ws, refusalMessage(session, client.user)); // taken off the class list, or signed out
}

/** Look again at everyone who is connected, after a change that can let people in or send them out. */
export function refreshEntry(sessionId: string): void {
  for (const client of [...getSessionUsers(sessionId)]) updateEntry(client);
  shareViewerCount(sessionId);
  broadcastRoomState(sessionId);
}

/** The organizer decides about a person, so it counts for every tab they have open. */
function decide(sessionId: string, userId: string, decision: keyof EntryLists, declinedMessage?: string): void {
  recordDecision(sessionId, userId, decision);
  store.save(); // before anyone is told, so a restart cannot undo it
  const theirs = [...getSessionUsers(sessionId)].filter((c) => c.user?.id === userId);
  for (const client of theirs) {
    if (decision !== 'accepted') getWaitingMap(sessionId).delete(client.clientId);
    // Before their new state: a page that asks again by itself after a lost connection must know this was a "no".
    if (declinedMessage) send(client, 'room:declined', { message: declinedMessage });
    updateEntry(client);
  }
  shareViewerCount(sessionId);
  broadcastRoomState(sessionId);
}

/**
 * Anyone may come in, or only people the organizer accepts. Switching to "accept" sends out nobody who is signed in
 * and watching. A class has its list, so this does nothing there.
 */
export function setApprovalRequired(session: KabSession, required: boolean): void {
  if (session.isPrivateClass) return;
  if (required) {
    for (const client of getSessionUsers(session.id)) {
      if (client.user && isWatching(client)) recordDecision(session.id, client.user.id, 'accepted');
    }
  } else {
    forgetDeclined(session.id);
  }
  session.requireApproval = required;
  store.save();
  broadcastToSession(session.id, 'room:approval_updated', { requireApproval: required });
  refreshEntry(session.id);
}

const DECLINED = 'The organizer did not accept your request.';
const REMOVED = 'The organizer removed you from this session.';

/** Pages send these without a click, so one can still arrive just after someone was sent out. That needs no error. */
const AUTOMATIC_EVENTS = new Set(['room:media_state', 'rtc:signal', 'captions:append']);

/** How long a socket for a private session may wait for its sign-in message. */
const AUTH_WAIT_MS = 5000;

function resolveUserFromToken(token: string | null): StoredUser | null {
  if (!token) return null;
  const tokenHash = hashToken(token);
  const record = store.state.tokens.find(
    (t) => t.tokenHash === tokenHash && new Date(t.expiresAt) > new Date(),
  );
  if (!record) return null;
  const user = store.state.users.find((u) => u.id === record.userId && u.isActive);
  return user ?? null;
}

function sendError(ws: WebSocket, message: string): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ event: 'error', payload: { message } }));
  }
}

export function attachWebSocketServer(httpServer: HttpServer): void {
  // Room slides are sent as images (up to 550 KB of text), so the limit sits just above that.
  const wss = new WebSocketServer({ server: httpServer, path: '/ws', maxPayload: 640 * 1024 });

  startPresenceCheckpoint();

  // The bell refreshes at once on any page that has a connection open (other pages poll).
  setNotificationListener((userId, n) => {
    const packet = JSON.stringify({ event: 'notification:new', payload: { id: n.id, kind: n.kind } });
    for (const set of sessionClients.values()) {
      for (const c of set) {
        if (c.user?.id === userId && c.ws.readyState === WebSocket.OPEN) c.ws.send(packet);
      }
    }
  });

  // Badges and streaks are told to the person on every connection they have open.
  setAwardNotifier((userId, notice) => {
    notifyAward(userId, notice); // also lands in the bell (and push, if allowed)
    const packet = JSON.stringify({ event: 'engagement:award', payload: notice });
    for (const set of sessionClients.values()) {
      for (const c of set) {
        if (c.user?.id === userId && c.ws.readyState === WebSocket.OPEN) c.ws.send(packet);
      }
    }
  });

  wss.on('connection', (ws, req) => {
    const reqUrl = new URL(req.url ?? '/ws', 'http://localhost');
    const sessionId = reqUrl.searchParams.get('sessionId') ?? '';
    // Sign-in: the httpOnly session cookie (our own origin only; otherwise another site could open a socket as the
    // signed-in person), or a first message {event:'auth', payload:{token}} for clients without the cookie.
    // The token is never accepted in the URL, so it cannot end up in server, proxy or browser logs.
    const originOk = isSameOrigin(req.headers.origin, req.headers.host, req.headers['x-forwarded-host']);
    const cookieUser = originOk ? resolveUserFromToken(sessionTokenFromCookies(req.headers)) : null;
    const monitor = reqUrl.searchParams.get('monitor') === '1';

    const found = findSession(sessionId);
    if (!found) {
      refuse(ws, 'This session was not found.');
      return;
    }
    const sess: KabSession = found;

    if (!canOpenSession(sess, cookieUser)) {
      if (cookieUser) {
        refuse(ws, refusalMessage(sess, cookieUser));
        return;
      }
      // A private class needs to know who this is first. Wait a few seconds for the auth message.
      const giveUp = setTimeout(() => refuse(ws, refusalMessage(sess, null)), AUTH_WAIT_MS);
      ws.once('message', (raw) => {
        clearTimeout(giveUp);
        let who: StoredUser | null = null;
        try {
          const first = JSON.parse(raw.toString()) as { event?: string; payload?: { token?: unknown } };
          if (first.event === 'auth') {
            who = resolveUserFromToken(typeof first.payload?.token === 'string' ? first.payload.token : null);
          }
        } catch {
          /* falls through to refusal */
        }
        if (canOpenSession(sess, who)) admit(who, true);
        else refuse(ws, refusalMessage(sess, who));
      });
      ws.on('close', () => clearTimeout(giveUp));
      return;
    }

    admit(cookieUser, false);

    function admit(user: StoredUser | null, announceAuth: boolean) {
    const clientId = `cl-${randomUUID()}`;
    const meta: ClientMeta = {
      ws,
      clientId,
      sessionId,
      user,
      entry: entryFor(sess, user),
      lastChatAt: 0,
      bursts: [],
      presenceUserId: undefined,
      monitor,
    };

    const clients = getSessionUsers(sessionId);
    clients.add(meta);
    syncPresence(meta);

    // Send initial authoritative state to connecting client
    sendSnapshot(meta);
    if (announceAuth) send(meta, 'auth:ok', { userId: user?.id ?? null });
    shareViewerCount(sessionId);
    if (isOrganizerClient(meta)) broadcastRoomState(sessionId); // people at the door see that someone can let them in

    ws.on('message', (raw) => {
      let parsed: { event?: string; payload?: Record<string, unknown> };
      try {
        parsed = JSON.parse(raw.toString()) as { event?: string; payload?: Record<string, unknown> };
      } catch {
        return;
      }

      const event = parsed.event;
      const payload = parsed.payload ?? {};
      const actor = meta.user;
      const role: UserRole = actor?.role ?? 'VISITOR';

      if (event === 'auth' || event === 'auth:refresh') {
        const next = resolveUserFromToken(typeof payload.token === 'string' ? payload.token : null);
        if (next?.id !== meta.user?.id) {
          // The seat and the request belong to the person who was here before.
          leaveSeat(meta);
          getWaitingMap(sessionId).delete(meta.clientId);
        }
        meta.user = next;
        updateEntry(meta);
        syncPresence(meta);
        send(meta, 'auth:ok', { userId: next?.id ?? null });
        shareViewerCount(sessionId);
        broadcastComingAndGoing(sessionId);
        return;
      }

      // Require authenticated Member+ for any mutation
      if (!actor || role === 'VISITOR') {
        sendError(ws, 'Please sign in as a member to participate.');
        return;
      }

      // Someone at the door can ask to come in, and nothing else.
      if (meta.entry !== 'in' && event !== 'room:join') {
        if (!AUTOMATIC_EVENTS.has(event ?? '')) sendError(ws, 'You can do this once the organizer lets you in.');
        return;
      }

      const currentMod = store.getModeration(sessionId);

      // Chat message
      if (event === 'chat:send') {
        if (currentMod.chatLocked && !isStaffOrHost(role)) {
          sendError(ws, 'Chat is currently locked by the host.');
          return;
        }
        const now = Date.now();
        if (
          currentMod.slowModeSeconds > 0 &&
          !isStaffOrHost(role) &&
          now - meta.lastChatAt < currentMod.slowModeSeconds * 1000
        ) {
          sendError(ws, `Slow mode is active (${currentMod.slowModeSeconds}s between messages).`);
          return;
        }
        let text = String(payload.text ?? '').trim().slice(0, 400);
        let stickerId: string | undefined;
        if (payload.stickerId !== undefined) {
          const sticker = getSticker(payload.stickerId);
          if (!sticker) {
            sendError(ws, 'That sticker is not available.');
            return;
          }
          if (!allowBurst(meta.bursts, now)) return; // same limit as reactions
          stickerId = sticker.id;
          text = sticker.label; // the server decides the words, never the client
        }
        if (!text && !stickerId) return;

        for (const word of currentMod.blockedWords) {
          if (word.trim()) {
            const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            text = text.replace(new RegExp(escaped, 'gi'), '***');
          }
        }

        meta.lastChatAt = now;
        const displayName = actor.nickname?.trim() || actor.fullName;
        const msg = {
          id: `msg-${randomUUID()}`,
          sessionId,
          userId: actor.id,
          userName: displayName,
          userRole: actor.role,
          text,
          stickerId,
          upvotes: 0,
          createdAt: new Date().toISOString(),
        };
        if (!store.state.messages[sessionId]) store.state.messages[sessionId] = [];
        store.state.messages[sessionId].push(msg);
        recordChat(actor.id, sessionId);
        store.save();
        broadcastToSession(sessionId, 'chat:message', msg);
        return;
      }

      if (event === 'chat:upvote') {
        const msgId = String(payload.messageId ?? '');
        const list = store.state.messages[sessionId] ?? [];
        const target = list.find((m) => m.id === msgId);
        if (target) {
          target.upvotes += 1;
          store.save();
          broadcastToSession(sessionId, 'chat:upvoted', { messageId: msgId, upvotes: target.upvotes });
        }
        return;
      }

      if (event === 'reaction:heart') {
        const rawEmoji = typeof payload.emoji === 'string' ? payload.emoji.trim() : '❤️';
        if (!isAllowedReaction(rawEmoji)) {
          sendError(ws, 'That reaction is not available.');
          return;
        }
        // About 5 per second per person. Extra ones are dropped quietly so a held-down button does not spam errors.
        if (!allowBurst(meta.bursts, Date.now())) return;
        const emoji = rawEmoji;
        const rawLeft =
          typeof payload.leftPercent === 'number' && Number.isFinite(payload.leftPercent)
            ? Math.max(8, Math.min(92, Math.round(payload.leftPercent)))
            : undefined;
        const burstId =
          typeof payload.id === 'string' && /^[a-zA-Z0-9_-]{4,48}$/.test(payload.id)
            ? payload.id
            : `rxn-${randomUUID()}`;
        recordReaction(sessionId);
        broadcastToSession(sessionId, 'reaction:heart', {
          id: burstId,
          emoji,
          leftPercent: rawLeft,
          userName: actor.nickname?.trim() || actor.fullName,
        });
        return;
      }

      // Host / Moderator chat controls
      if (event === 'chat:pin') {
        if (!isStaffOrHost(role)) {
          sendError(ws, 'Only hosts or moderators can pin messages.');
          return;
        }
        const messageId = typeof payload.messageId === 'string' ? payload.messageId : null;
        currentMod.pinnedMessageId = currentMod.pinnedMessageId === messageId ? null : messageId;
        const list = store.state.messages[sessionId] ?? [];
        for (const m of list) {
          m.pinned = m.id === currentMod.pinnedMessageId;
        }
        store.save();
        broadcastToSession(sessionId, 'moderation:update', currentMod);
        return;
      }

      if (event === 'chat:delete') {
        if (!isStaffOrHost(role)) {
          sendError(ws, 'Only hosts or moderators can delete messages.');
          return;
        }
        const messageId = String(payload.messageId ?? '');
        store.state.messages[sessionId] = (store.state.messages[sessionId] ?? []).filter(
          (m) => m.id !== messageId,
        );
        if (currentMod.pinnedMessageId === messageId) currentMod.pinnedMessageId = null;
        store.save();
        broadcastToSession(sessionId, 'chat:deleted', { messageId });
        return;
      }

      if (event === 'host:moderation') {
        if (!isStaffOrHost(role)) {
          sendError(ws, 'Only hosts or moderators can change room settings.');
          return;
        }
        if (typeof payload.chatLocked === 'boolean') currentMod.chatLocked = payload.chatLocked;
        if (typeof payload.slowModeSeconds === 'number') {
          currentMod.slowModeSeconds = Math.max(0, Math.min(120, payload.slowModeSeconds));
        }
        if (Array.isArray(payload.blockedWords)) {
          currentMod.blockedWords = payload.blockedWords
            .map((w) => String(w).trim().toLowerCase())
            .filter(Boolean)
            .slice(0, 50);
        }
        store.save();
        broadcastToSession(sessionId, 'moderation:update', currentMod);
        return;
      }

      // Q&A
      if (event === 'qa:ask') {
        const text = String(payload.text ?? '').trim().slice(0, 320);
        if (!text) return;
        const q = {
          id: `qa-${randomUUID()}`,
          sessionId,
          authorId: actor.id,
          authorName: actor.nickname?.trim() || actor.fullName,
          text,
          upvoterIds: [actor.id],
          answered: false,
          createdAt: new Date().toISOString(),
        };
        if (!store.state.questions[sessionId]) store.state.questions[sessionId] = [];
        store.state.questions[sessionId].push(q);
        recordQuestion(actor.id, sessionId);
        store.save();
        broadcastToSession(sessionId, 'qa:updated', store.state.questions[sessionId]);
        return;
      }

      if (event === 'qa:upvote') {
        const qId = String(payload.questionId ?? '');
        const list = store.state.questions[sessionId] ?? [];
        const target = list.find((q) => q.id === qId);
        if (target) {
          if (target.upvoterIds.includes(actor.id)) {
            target.upvoterIds = target.upvoterIds.filter((id) => id !== actor.id);
          } else {
            target.upvoterIds.push(actor.id);
          }
          store.save();
          broadcastToSession(sessionId, 'qa:updated', list);
        }
        return;
      }

      if (event === 'qa:answer') {
        if (!isStaffOrHost(role)) {
          sendError(ws, 'Only hosts or moderators can mark Q&A questions answered.');
          return;
        }
        const qId = String(payload.questionId ?? '');
        const list = store.state.questions[sessionId] ?? [];
        const target = list.find((q) => q.id === qId);
        if (target) {
          target.answered = !target.answered;
          store.save();
          broadcastToSession(sessionId, 'qa:updated', list);
        }
        return;
      }

      // Polls
      if (event === 'poll:create') {
        if (!isStaffOrHost(role)) {
          sendError(ws, 'Only hosts or moderators can launch polls.');
          return;
        }
        const question = String(payload.question ?? '').trim().slice(0, 180);
        const rawOpts = Array.isArray(payload.options) ? payload.options : [];
        const options = rawOpts
          .map((o) => String(o).trim().slice(0, 80))
          .filter(Boolean)
          .slice(0, 5)
          .map((label) => ({ id: `opt-${randomUUID()}`, label, voterIds: [] }));
        if (!question || options.length < 2) return;
        const poll = {
          id: `poll-${randomUUID()}`,
          sessionId,
          question,
          options,
          closed: false,
          createdAt: new Date().toISOString(),
        };
        if (!store.state.polls[sessionId]) store.state.polls[sessionId] = [];
        store.state.polls[sessionId].unshift(poll);
        store.save();
        broadcastToSession(sessionId, 'polls:updated', store.state.polls[sessionId]);
        return;
      }

      if (event === 'poll:vote') {
        const pollId = String(payload.pollId ?? '');
        const optionId = String(payload.optionId ?? '');
        const list = store.state.polls[sessionId] ?? [];
        const poll = list.find((p) => p.id === pollId);
        if (poll && !poll.closed) {
          for (const opt of poll.options) {
            opt.voterIds = opt.voterIds.filter((id) => id !== actor.id);
            if (opt.id === optionId) {
              opt.voterIds.push(actor.id);
            }
          }
          recordPollVote(actor.id, sessionId, poll.id);
          store.save();
          broadcastToSession(sessionId, 'polls:updated', list);
        }
        return;
      }

      // Room participation, waiting room & raise-hand speaker flow
      if (event === 'room:join') {
        if (meta.entry === 'in') {
          if (takeSeat(meta, payload)) broadcastComingAndGoing(sessionId);
          return;
        }
        // An earlier "no" stands until the person asks again themselves. A reload does not ask.
        const before = meta.entry === 'declined' || meta.entry === 'removed' ? meta.entry : undefined;
        if (before && payload.forceRequest !== true) {
          send(meta, 'room:declined', { message: before === 'removed' ? REMOVED : DECLINED });
          return;
        }
        const waiting = getWaitingMap(sessionId);
        if (waiting.has(meta.clientId)) return;
        const isNew = !waitingList(sessionId).some((g) => g.userId === actor.id);
        waiting.set(meta.clientId, {
          clientId: meta.clientId,
          userId: actor.id,
          // The full name, not the nickname: the organizer has to know who this is.
          fullName: actor.fullName,
          requestedAt: new Date().toISOString(),
          before,
        });
        if (isNew && !organizerHere(sessionId)) notifyJoinRequest(sess, actor.fullName);
        broadcastComingAndGoing(sessionId);
        return;
      }

      if (event === 'room:admit_guest' || event === 'room:admit_all' || event === 'room:deny_guest') {
        if (!isSessionOrganizer(actor, sess)) {
          sendError(ws, 'Only the session organizer can accept or decline viewers.');
          return;
        }
        if (event === 'room:admit_all') {
          // Someone who was declined or removed before gets their own answer.
          for (const g of waitingList(sessionId)) if (!g.before) recordDecision(sessionId, g.userId, 'accepted');
          store.save();
          refreshEntry(sessionId);
          return;
        }
        const guest = getWaitingMap(sessionId).get(String(payload.clientId ?? ''));
        if (!guest) return;
        if (event === 'room:admit_guest') decide(sessionId, guest.userId, 'accepted');
        else decide(sessionId, guest.userId, guest.before === 'removed' ? 'removed' : 'declined', DECLINED);
        return;
      }

      if (event === 'room:set_approval') {
        if (!isSessionOrganizer(actor, sess)) {
          sendError(ws, 'Only the session organizer can change viewer permission settings.');
          return;
        }
        setApprovalRequired(sess, Boolean(payload.requireApproval));
        return;
      }

      if (event === 'room:media_state') {
        const participants = getRoomParticipants(sessionId);
        const p = participants.get(meta.clientId);
        if (p) {
          if (typeof payload.micOn === 'boolean') p.micOn = p.isSpeaker ? payload.micOn && !p.mutedByHost : false;
          if (typeof payload.camOn === 'boolean') p.camOn = p.isSpeaker ? payload.camOn : false;
          if (typeof payload.screenSharing === 'boolean') p.screenSharing = p.isSpeaker ? payload.screenSharing : false;
          if (typeof payload.speaking === 'boolean') p.speaking = payload.speaking && p.micOn;
          const slideBefore = p.sharedSlideUrl ?? null;
          if (payload.sharedSlideUrl === null) {
            p.sharedSlideUrl = null;
          } else if (
            p.isSpeaker &&
            typeof payload.sharedSlideUrl === 'string' &&
            /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(payload.sharedSlideUrl) &&
            payload.sharedSlideUrl.length <= 550_000
          ) {
            p.sharedSlideUrl = payload.sharedSlideUrl;
          }
          const slideNow = p.sharedSlideUrl ?? null;
          broadcastRoomPeer(sessionId, p.clientId, {
            micOn: p.micOn,
            camOn: p.camOn,
            screenSharing: p.screenSharing,
            speaking: p.speaking,
            ...(slideNow !== slideBefore ? { sharedSlideUrl: slideNow } : {}),
          });
        }
        return;
      }

      if (event === 'room:raise_hand') {
        const participants = getRoomParticipants(sessionId);
        const p = participants.get(meta.clientId);
        if (p) {
          p.handRaised = typeof payload.raised === 'boolean' ? payload.raised : !p.handRaised;
          broadcastRoomPeer(sessionId, p.clientId, { handRaised: p.handRaised });
        }
        return;
      }

      if (event === 'room:approve_speaker' || event === 'room:demote_speaker') {
        if (!isSessionOrganizer(actor, sess)) {
          sendError(ws, 'Only the session organizer can approve or remove speakers.');
          return;
        }
        const targetClientId = String(payload.clientId ?? '');
        const participants = getRoomParticipants(sessionId);
        const target = participants.get(targetClientId);
        if (target) {
          const promote = event === 'room:approve_speaker';
          const hadHandUp = target.handRaised;
          if (promote && hadHandUp && !target.isSpeaker && target.userId) {
            notifyHandApproved(target.userId, sess);
          }
          target.isSpeaker = promote;
          target.handRaised = false;
          target.mutedByHost = false;
          if (!promote) {
            target.micOn = false;
            target.camOn = false;
            target.screenSharing = false;
            target.sharedSlideUrl = null;
            target.speaking = false;
          }
          // Camera, microphone and screen only flow while the media server says yes.
          syncVideoRights(sessionId, target.userId);
          broadcastRoomState(sessionId);
        }
        return;
      }

      if (event === 'room:mute_peer' || event === 'room:remove_peer') {
        if (!isSessionOrganizer(actor, sess)) {
          sendError(ws, 'Only the session organizer can control room participants.');
          return;
        }
        const target = getRoomParticipants(sessionId).get(String(payload.clientId ?? ''));
        if (!target) return;
        if (event === 'room:remove_peer') {
          const targetUser = store.state.users.find((u) => u.id === target.userId);
          if (targetUser && isSessionOrganizer(targetUser, sess)) {
            sendError(ws, 'The organizer and admins cannot be removed.');
            return;
          }
          decide(sessionId, target.userId, 'removed', REMOVED);
          return;
        }
        target.micOn = false;
        target.speaking = false;
        target.mutedByHost = true;
        // Take the microphone permission away so the person cannot simply unmute.
        syncVideoRights(sessionId, target.userId);
        broadcastRoomState(sessionId);
        return;
      }

      if (event === 'room:end_for_all') {
        if (!isSessionOrganizer(actor, sess)) {
          sendError(ws, 'Only the session organizer can end a session for everyone.');
          return;
        }
        currentMod.endedForAll = true;
        sess.status = 'REPLAY';
        store.save();
        void getVideoProvider().closeRoom(sessionId);
        broadcastToSession(sessionId, 'room:ended', { endedBy: actor.fullName });
        return;
      }

      if (event === 'rtc:signal') {
        const participants = getRoomParticipants(sessionId);
        if (!participants.has(meta.clientId)) return;
        const targetClientId = String(payload.targetClientId ?? '');
        if (!targetClientId || !participants.has(targetClientId)) return;
        const targetConn = Array.from(clients).find((c) => c.clientId === targetClientId);
        if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
          targetConn.ws.send(
            JSON.stringify({
              event: 'rtc:signal',
              payload: {
                fromClientId: meta.clientId,
                fromUserId: actor.id,
                description: payload.description ?? undefined,
                candidate: payload.candidate ?? undefined,
                trackKinds: payload.trackKinds ?? undefined,
              },
            }),
          );
        }
        return;
      }

      // Collaborative Workspace (Notes, Tasks, Code)
      if (event === 'workspace:update_notes') {
        const wsState = store.getWorkspace(sessionId);
        wsState.notes = String(payload.notes ?? '').slice(0, 20_000);
        store.save();
        broadcastToSession(sessionId, 'workspace:updated', wsState);
        return;
      }

      if (event === 'workspace:update_code') {
        const wsState = store.getWorkspace(sessionId);
        if (
          payload.codeLanguage === 'python' ||
          payload.codeLanguage === 'typescript' ||
          payload.codeLanguage === 'bash'
        ) {
          wsState.codeLanguage = payload.codeLanguage;
        }
        if (typeof payload.code === 'string') {
          wsState.code = payload.code.slice(0, 20_000);
        }
        store.save();
        broadcastToSession(sessionId, 'workspace:updated', wsState);
        return;
      }

      if (event === 'workspace:add_task') {
        const title = String(payload.title ?? '').trim().slice(0, 140);
        if (!title) return;
        const wsState = store.getWorkspace(sessionId);
        wsState.tasks.push({
          id: `tsk-${randomUUID()}`,
          title,
          assignee: actor.fullName,
          done: false,
        });
        store.save();
        broadcastToSession(sessionId, 'workspace:updated', wsState);
        return;
      }

      if (event === 'workspace:toggle_task') {
        const taskId = String(payload.taskId ?? '');
        const wsState = store.getWorkspace(sessionId);
        const task = wsState.tasks.find((t) => t.id === taskId);
        if (task) {
          task.done = !task.done;
          store.save();
          broadcastToSession(sessionId, 'workspace:updated', wsState);
        }
        return;
      }

      if (event === 'workspace:delete_task') {
        const taskId = String(payload.taskId ?? '');
        const wsState = store.getWorkspace(sessionId);
        wsState.tasks = wsState.tasks.filter((t) => t.id !== taskId);
        store.save();
        broadcastToSession(sessionId, 'workspace:updated', wsState);
        return;
      }

      // Live captions broadcast (from SpeechRecognition on speaker/host browser)
      if (event === 'captions:append') {
        const text = String(payload.text ?? '').trim().slice(0, 280);
        if (!text) return;
        if (!store.state.captions[sessionId]) store.state.captions[sessionId] = [];
        const line = {
          id: `cap-${randomUUID()}`,
          speakerName: actor.nickname?.trim() || actor.fullName,
          text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        store.state.captions[sessionId].push(line);
        if (store.state.captions[sessionId].length > 50) {
          store.state.captions[sessionId].shift();
        }
        store.save();
        broadcastToSession(sessionId, 'captions:line', line);
      }
    });

    ws.on('close', () => {
      const wasOrganizer = isOrganizerClient(meta);
      clients.delete(meta);
      syncPresence(meta, true);
      const hadSeat = getRoomParticipants(sessionId).delete(meta.clientId);
      const hadRequest = getWaitingMap(sessionId).delete(meta.clientId);
      shareViewerCount(sessionId);
      if (hadSeat || hadRequest || wasOrganizer) broadcastComingAndGoing(sessionId);
    });
    }
  });
}
