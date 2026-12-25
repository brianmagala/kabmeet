// The chat of a session: who may write, what a message may hold, and what helpers can do about it.
// ws.ts hands every chat event of someone who is inside the session to handleChat, and delivers what it says.
// Nothing here decides who is inside: that is access.ts.
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { isSessionOrganizer } from './access';
import { isStaffOrHost } from './auth';
import { isClubMember } from './clubs';
import { recordChat } from './engagement';
import { mayUsePack, spendBytes } from './rewards';
import { store, type SessionModerationState, type StoredUser } from './store';
import {
  CHAT_AUDIENCES,
  CHEERS,
  GIF_GAP_MS,
  PAUSE_MINUTES,
  hasLink,
  isBlank,
  measureMessage,
  shortWait,
  tidyMessage,
  type ChatAudience,
} from '../src/shared/chat';
import { getGif } from '../src/shared/gifs';
import { allowBurst } from '../src/shared/reactions';
import { STICKER_PACKS, getSticker } from '../src/shared/stickers';
import type { ChatMessage, ChatStanding, KabSession, SessionRealtimeState } from '../src/types/kabmeet';

const MAX_STORED = 500;
const FIRST_PACKAGE = 200;
const MAX_QUOTE = 140;
/** Nobody types this fast. It stops scripts, and leaves room for a class that answers a quick question. */
const FAST = { messages: 30, ms: 10_000 };

export interface StoredChatMessage extends ChatMessage {
  /** Who likes it. Pages only get the number, and whether they are one of them. */
  likedBy?: string[];
}

/** One event from one page, and the ways to answer it. */
export interface ChatCall {
  session: KabSession;
  user: StoredUser;
  /** On stage in the room right now. */
  onStage: boolean;
  /** Times of this page's recent reactions and stickers (ws.ts), for the limit per second. */
  bursts: number[];
  /** Answers only this page. */
  reply: (event: string, payload: unknown) => void;
  /** Tells everyone inside, or only the people `to` picks. */
  tell: (event: string, payload: unknown, to?: (user: StoredUser | null) => boolean) => void;
}

// ---------------------------------------------------------------------------------------------
// Who may do what

/** People who keep a chat in order: the organizer of the session, and everyone with a staff role. */
function isHelper(user: StoredUser | null, session: KabSession): boolean {
  return user !== null && (isStaffOrHost(user.role) || isSessionOrganizer(user, session));
}

/** Everyone in a class belongs to it. Elsewhere the club of the session counts. */
function isMember(user: StoredUser | null, session: KabSession): boolean {
  return user !== null && (session.isPrivateClass || isClubMember(session.communitySlug, user.id));
}

function mayAct(rule: ChatAudience, user: StoredUser, session: KabSession): boolean {
  return rule === 'everyone' || isHelper(user, session) || (rule === 'members' && isMember(user, session));
}

const linkRule = (mod: SessionModerationState): ChatAudience => mod.links ?? 'members';
const pictureRule = (mod: SessionModerationState): ChatAudience => mod.pictures ?? 'everyone';

/** How long someone is still paused. Undefined when they may write. */
function quietFor(mod: SessionModerationState, userId: string, now: number): number | 'session' | undefined {
  const until = mod.quiet?.[userId];
  if (until === undefined || until === 'session') return until;
  return until > now ? until - now : undefined;
}

const pausedMessage = (quiet: number | 'session'): string =>
  quiet === 'session' ? 'The host paused you for this session.' : `The host paused you. You can write again in ${shortWait(quiet)}.`;

/** When a person last wrote in a session, on whichever page. In memory only: after a restart everyone may write at once. */
interface Pace {
  lastAt: number;
  gifAt: number;
  recent: number[];
}
const paces = new Map<string, Pace>();

function paceOf(sessionId: string, userId: string, now: number): Pace {
  if (paces.size > 5000) {
    for (const [key, p] of paces) if (now - p.lastAt > 5 * 60_000) paces.delete(key);
  }
  const key = `${sessionId} ${userId}`;
  let pace = paces.get(key);
  if (!pace) paces.set(key, (pace = { lastAt: 0, gifAt: 0, recent: [] }));
  return pace;
}

// ---------------------------------------------------------------------------------------------
// What a page gets

function forPage({ likedBy, ...message }: StoredChatMessage, userId?: string): ChatMessage {
  return userId && likedBy?.includes(userId) ? { ...message, liked: true } : message;
}

function pausedPeople(mod: SessionModerationState, now: number): NonNullable<ChatStanding['paused']> {
  return Object.keys(mod.quiet ?? {}).flatMap((userId) => {
    const quietMs = quietFor(mod, userId, now);
    const user = store.state.users.find((u) => u.id === userId);
    return user && quietMs !== undefined ? [{ userId, name: displayName(user), quietMs }] : [];
  });
}

function standingOf(session: KabSession, user: StoredUser | null, now: number): ChatStanding {
  const mod = store.getModeration(session.id);
  const helper = isHelper(user, session);
  const lastAt = user ? paceOf(session.id, user.id, now).lastAt : 0;
  return {
    links: linkRule(mod),
    pictures: pictureRule(mod),
    helper,
    member: isMember(user, session),
    lockedPacks: user ? STICKER_PACKS.filter((p) => !mayUsePack(user.id, p.id)).map((p) => p.id) : [],
    quietMs: user && !helper ? quietFor(mod, user.id, now) : undefined,
    waitMs: helper ? 0 : Math.max(0, lastAt + mod.slowModeSeconds * 1000 - now),
    paused: helper ? pausedPeople(mod, now) : undefined,
  };
}

type ChatSnapshot = Pick<
  SessionRealtimeState,
  'chatLocked' | 'slowModeSeconds' | 'blockedWords' | 'pinnedMessageId' | 'messages' | 'chat'
>;

/** The chat as a page gets it when it opens. Someone who is not inside gets no messages and no names. */
export function chatSnapshot(session: KabSession, user: StoredUser | null, inside: boolean, now = Date.now()): ChatSnapshot {
  const mod = store.getModeration(session.id);
  const all = store.state.messages[session.id] ?? [];
  const older = all.slice(0, -FIRST_PACKAGE).filter((m) => m.id === mod.pinnedMessageId);
  return {
    chatLocked: mod.chatLocked,
    slowModeSeconds: mod.slowModeSeconds,
    blockedWords: inside ? mod.blockedWords : [],
    pinnedMessageId: inside ? mod.pinnedMessageId : null,
    messages: inside ? [...older, ...all.slice(-FIRST_PACKAGE)].map((m) => forPage(m, user?.id)) : [],
    chat: standingOf(session, inside ? user : null, now),
  };
}

// ---------------------------------------------------------------------------------------------
// Keeping the list short

/** Drops the oldest messages over the limit. The pinned one stays, however old it is. */
function dropOldest(sessionId: string): void {
  const list = store.state.messages[sessionId] ?? [];
  let extra = list.length - MAX_STORED;
  if (extra <= 0) return;
  const mod = store.getModeration(sessionId);
  mod.droppedMessages = (mod.droppedMessages ?? 0) + extra;
  store.state.messages[sessionId] = list.filter((m) => m.id === mod.pinnedMessageId || extra-- <= 0);
}

/** Data files from before the limit can hold more. */
export function trimStoredChats(): void {
  for (const sessionId of Object.keys(store.state.messages)) dropOldest(sessionId);
}

// ---------------------------------------------------------------------------------------------
// Writing

const sendSchema = z.object({
  nonce: z.string().regex(/^[\w-]{8,64}$/).optional(),
  text: z.string().max(20_000).default(''),
  stickerId: z.string().max(80).optional(),
  gifId: z.string().max(80).optional(),
  /** The id of the message this one answers. What it said is looked up here, never taken from the browser. */
  replyTo: z.string().max(80).optional(),
  cheer: z.literal(CHEERS).optional(),
});
type Draft = z.infer<typeof sendSchema>;

/** Why a message is not taken, in words for the person who wrote it. */
interface Refusal {
  message: string;
  /** It may go out after this time. */
  waitMs?: number;
}

const displayName = (user: StoredUser): string => user.nickname?.trim() || user.fullName;

function withoutBlockedWords(text: string, words: string[]): string {
  const listed = words.filter((w) => w.trim()).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return listed.length > 0 ? text.replace(new RegExp(listed.join('|'), 'gi'), '***') : text;
}

/** Is this person allowed to write right now, whatever it is? */
function whyNotNow({ session, user }: ChatCall, pace: Pace, now: number): Refusal | null {
  if (!isHelper(user, session)) {
    const mod = store.getModeration(session.id);
    if (mod.chatLocked) return { message: 'The host locked the chat.' };
    const quiet = quietFor(mod, user.id, now);
    if (quiet !== undefined) return { message: pausedMessage(quiet), waitMs: quiet === 'session' ? undefined : quiet };
    const slow = pace.lastAt + mod.slowModeSeconds * 1000 - now;
    if (mod.slowModeSeconds > 0 && slow > 0) {
      return { message: `Slow mode: one message every ${mod.slowModeSeconds} s. You can write again in ${shortWait(slow)}.`, waitMs: slow };
    }
  }
  pace.recent = pace.recent.filter((t) => now - t < FAST.ms);
  if (pace.recent.length >= FAST.messages) {
    const waitMs = pace.recent[0]! + FAST.ms - now;
    return { message: `That was very fast. You can write again in ${shortWait(waitMs)}.`, waitMs };
  }
  return null;
}

/** Is this something this person may send here? Returns the words of the message, which for a picture the server chooses. */
function readContent(draft: Draft, call: ChatCall, pace: Pace, now: number): { text: string } | Refusal {
  const { session, user, bursts } = call;
  const mod = store.getModeration(session.id);
  const onlyFor = (rule: ChatAudience, what: string) =>
    rule === 'members' ? `Only members of ${session.communityName} can send ${what} here.` : `Only the host and helpers can send ${what} here.`;

  if (draft.stickerId !== undefined || draft.gifId !== undefined) {
    if (!mayAct(pictureRule(mod), user, session)) return { message: onlyFor(pictureRule(mod), 'stickers and moving pictures') };
    if (draft.gifId !== undefined) {
      const gif = getGif(draft.gifId);
      if (!gif) return { message: 'That moving picture is not available.' };
      const waitMs = pace.gifAt + GIF_GAP_MS - now;
      if (waitMs > 0) {
        return { message: `One moving picture every ${GIF_GAP_MS / 1000} s. Yours can go out in ${shortWait(waitMs)}.`, waitMs };
      }
      return { text: gif.label };
    }
    const sticker = getSticker(draft.stickerId);
    if (!sticker) return { message: 'That sticker is not available.' };
    if (!mayUsePack(user.id, sticker.pack)) return { message: 'This sticker pack is still locked for you.' };
    if (!allowBurst(bursts, now)) return { message: 'That was very fast. Try again in a second.', waitMs: 1000 };
    return { text: sticker.label };
  }

  const text = tidyMessage(draft.text);
  if (isBlank(text)) return { message: 'Write something first.' };
  const size = measureMessage(text);
  if (size.tooLong) return { message: `This message is too long: ${size.length} of ${size.max} characters.` };
  if (!mayAct(linkRule(mod), user, session) && hasLink(text)) return { message: onlyFor(linkRule(mod), 'links') };
  return { text: withoutBlockedWords(text, mod.blockedWords) };
}

function quote(sessionId: string, messageId: string | undefined, blockedWords: string[]): ChatMessage['replyTo'] {
  const original = messageId && store.state.messages[sessionId]?.find((m) => m.id === messageId);
  if (!original) return undefined; // deleted while the answer was being written
  const text = withoutBlockedWords(original.text.replace(/\s+/g, ' '), blockedWords);
  return {
    id: original.id,
    userId: original.userId,
    userName: original.userName,
    text: text.length > MAX_QUOTE ? `${text.slice(0, MAX_QUOTE - 1)}…` : text,
  };
}

function sendMessage(payload: unknown, call: ChatCall, now: number): void {
  const { session, user } = call;
  const parsed = sendSchema.safeParse(payload);
  if (!parsed.success) {
    call.reply('chat:refused', { nonce: (payload as { nonce?: unknown }).nonce, message: 'This message could not be read.' });
    return;
  }
  const draft = parsed.data;
  const refuse = (why: Refusal) => call.reply('chat:refused', { nonce: draft.nonce, ...why });

  // Before every rule: the first one already counted, and only its confirmation got lost.
  const before = draft.nonce && store.state.messages[session.id]?.find((m) => m.nonce === draft.nonce && m.userId === user.id);
  if (before) {
    call.reply('chat:message', forPage(before, user.id));
    return;
  }

  const pace = paceOf(session.id, user.id, now);
  const notNow = whyNotNow(call, pace, now);
  if (notNow) return refuse(notNow);
  const content = readContent(draft, call, pace, now);
  if ('message' in content) return refuse(content);
  // Last, so nobody pays for a message that is then refused.
  if (draft.cheer && !spendBytes(user.id, draft.cheer, `Highlighted a message in ${session.title}`)) {
    return refuse({ message: `You need ${draft.cheer} Bytes to highlight a message. You earn them by studying.` });
  }

  pace.lastAt = now;
  pace.recent.push(now);
  if (draft.gifId) pace.gifAt = now;
  const mod = store.getModeration(session.id);
  const message: StoredChatMessage = {
    id: `msg-${randomUUID()}`,
    sessionId: session.id,
    userId: user.id,
    userName: displayName(user),
    userRole: user.role,
    text: content.text,
    gifId: draft.gifId,
    stickerId: draft.gifId ? undefined : draft.stickerId,
    replyTo: quote(session.id, draft.replyTo, mod.blockedWords),
    cheer: draft.cheer,
    fromHost: user.id === session.hostId || undefined,
    onStage: (call.onStage && user.id !== session.hostId) || undefined,
    upvotes: 0,
    nonce: draft.nonce,
    createdAt: new Date(now).toISOString(),
  };
  (store.state.messages[session.id] ??= []).push(message);
  dropOldest(session.id);
  recordChat(user.id, session.id);
  if (draft.cheer) store.save(); // Bytes were spent
  else store.saveSoon();
  call.tell('chat:message', message);
}

function likeMessage(payload: unknown, call: ChatCall, now: number): void {
  const { session, user } = call;
  const messageId = messageIdIn(payload);
  const message = store.state.messages[session.id]?.find((m) => m.id === messageId);
  if (!message) return;
  if (allowBurst(call.bursts, now)) {
    const liked = message.likedBy?.includes(user.id) ?? false;
    message.likedBy = liked ? message.likedBy!.filter((id) => id !== user.id) : [...(message.likedBy ?? []), user.id];
    message.upvotes = Math.max(0, message.upvotes + (liked ? -1 : 1));
    store.saveSoon();
    call.tell('chat:upvoted', { messageId, upvotes: message.upvotes });
  }
  call.tell('chat:liked', { messageId, liked: message.likedBy?.includes(user.id) ?? false }, (u) => u?.id === user.id);
}

// ---------------------------------------------------------------------------------------------
// What helpers do

const messageIdIn = (payload: unknown): string | null => {
  const id = (payload as { messageId?: unknown }).messageId;
  return typeof id === 'string' ? id : null;
};

/** Settings and the pinned message, for everyone. Never the list of paused people. */
function tellSettings({ session, tell }: ChatCall): void {
  const mod = store.getModeration(session.id);
  const pinned = store.state.messages[session.id]?.find((m) => m.id === mod.pinnedMessageId);
  tell('moderation:update', {
    chatLocked: mod.chatLocked,
    slowModeSeconds: mod.slowModeSeconds,
    blockedWords: mod.blockedWords,
    pinnedMessageId: mod.pinnedMessageId,
    // Complete, because a page may not have it any more, or not yet.
    pinnedMessage: pinned && forPage(pinned),
    links: linkRule(mod),
    pictures: pictureRule(mod),
  });
}

function pinMessage(payload: unknown, call: ChatCall): void {
  const mod = store.getModeration(call.session.id);
  const list = store.state.messages[call.session.id] ?? [];
  const messageId = messageIdIn(payload);
  if (messageId && !list.some((m) => m.id === messageId)) return;
  mod.pinnedMessageId = mod.pinnedMessageId === messageId ? null : messageId;
  for (const m of list) m.pinned = m.id === mod.pinnedMessageId || undefined;
  store.save();
  tellSettings(call);
}

function deleteMessage(payload: unknown, call: ChatCall): void {
  const { session, tell } = call;
  const messageId = messageIdIn(payload);
  const mod = store.getModeration(session.id);
  const list = (store.state.messages[session.id] ?? []).filter((m) => m.id !== messageId);
  for (const m of list) if (m.replyTo?.id === messageId) m.replyTo = { id: m.replyTo!.id, userName: '', text: '' };
  store.state.messages[session.id] = list;
  if (mod.pinnedMessageId === messageId) mod.pinnedMessageId = null;
  store.save();
  tell('chat:deleted', { messageId });
}

function clearChat({ session, tell }: ChatCall): void {
  store.state.messages[session.id] = [];
  store.getModeration(session.id).pinnedMessageId = null;
  store.save();
  tell('chat:cleared', {});
}

const quietSchema = z.object({
  userId: z.string().max(80),
  /** Minutes, the whole session, or null: they may write again. */
  time: z.union([z.literal(PAUSE_MINUTES), z.literal('session'), z.null()]),
});

function pausePerson(payload: unknown, call: ChatCall, now: number): void {
  const { session, reply, tell } = call;
  const parsed = quietSchema.safeParse(payload);
  const person = parsed.success ? store.state.users.find((u) => u.id === parsed.data.userId) : undefined;
  if (!parsed.success || !person) return reply('error', { message: 'This person was not found.' });
  if (isHelper(person, session)) return reply('error', { message: 'The organizer and helpers cannot be paused.' });

  const mod = store.getModeration(session.id);
  const { time } = parsed.data;
  const quiet = Object.fromEntries(Object.entries(mod.quiet ?? {}).filter(([id, until]) => id !== person.id && (until === 'session' || until > now)));
  if (time !== null) quiet[person.id] = time === 'session' ? time : now + time * 60_000;
  mod.quiet = quiet;
  store.save();
  tell('chat:standing', standingOf(session, person, now), (u) => u?.id === person.id);
  tell('chat:paused', { paused: pausedPeople(mod, now) }, (u) => isHelper(u, session));
}

function changeSettings(payload: Record<string, unknown>, call: ChatCall): void {
  const mod = store.getModeration(call.session.id);
  if (typeof payload.chatLocked === 'boolean') mod.chatLocked = payload.chatLocked;
  if (typeof payload.slowModeSeconds === 'number' && Number.isFinite(payload.slowModeSeconds)) {
    mod.slowModeSeconds = Math.max(0, Math.min(120, Math.round(payload.slowModeSeconds)));
  }
  if (Array.isArray(payload.blockedWords)) {
    mod.blockedWords = payload.blockedWords
      .map((w) => String(w).trim().toLowerCase().slice(0, 60))
      .filter(Boolean)
      .slice(0, 50);
  }
  const audience = z.enum(CHAT_AUDIENCES);
  mod.links = audience.safeParse(payload.links).data ?? mod.links;
  mod.pictures = audience.safeParse(payload.pictures).data ?? mod.pictures;
  store.save();
  tellSettings(call);
}

const HELPER_EVENTS: Record<string, { refusal: string; run: (payload: Record<string, unknown>, call: ChatCall, now: number) => void }> = {
  'chat:pin': { refusal: 'Only hosts or moderators can pin messages.', run: pinMessage },
  'chat:delete': { refusal: 'Only hosts or moderators can delete messages.', run: deleteMessage },
  'chat:clear': { refusal: 'Only hosts or moderators can clear the chat.', run: (_payload, call) => clearChat(call) },
  'chat:quiet': { refusal: 'Only hosts or moderators can pause someone.', run: pausePerson },
  'host:moderation': { refusal: 'Only hosts or moderators can change room settings.', run: changeSettings },
};

/** Handles one event of a signed-in person who is inside the session. False when the chat has nothing to do with it. */
export function handleChat(event: string, payload: Record<string, unknown>, call: ChatCall, now = Date.now()): boolean {
  const quiet = isHelper(call.user, call.session) ? undefined : quietFor(store.getModeration(call.session.id), call.user.id, now);
  if (event === 'chat:send') sendMessage(payload, call, now);
  else if (event === 'chat:upvote') likeMessage(payload, call, now);
  else if (event === 'qa:ask' && quiet !== undefined) call.reply('error', { message: pausedMessage(quiet) }); // a pause is for everything they write
  else if (Object.hasOwn(HELPER_EVENTS, event)) {
    const { refusal, run } = HELPER_EVENTS[event]!;
    if (isHelper(call.user, call.session)) run(payload, call, now);
    else call.reply('error', { message: refusal });
  } else return false;
  return true;
}
