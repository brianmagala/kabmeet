// Who may come into a session. All the rules are here; the websocket, the video token and the pages follow them.
//
//   Anyone            the organizer opened the session: people walk straight in
//   People I accept   each person asks, and the organizer accepts or declines
//   Class             students on the class list walk straight in, nobody else can come in or ask
//
// Accepted once is accepted for that session: a lost connection or a reload does not mean asking again.
// Someone the organizer removed stays out of all three until the organizer lets them back in.
import { store, type EntryLists, type StoredUser } from './store';
import { studentKey } from '../src/shared/students';
import type { KabSession, SessionEntry } from '../src/types/kabmeet';

/** The person who created the session, or an admin. Nobody else decides who comes in. */
export function isSessionOrganizer(user: StoredUser, session: KabSession | undefined): boolean {
  return user.role === 'ADMIN' || Boolean(session && user.id === session.hostId);
}

/** The keys of each class list. A list is replaced as a whole when it changes, so its keys never go out of date. */
const listKeys = new WeakMap<string[], Set<string>>();

/** Is this student on the class list, by email or by registration number? */
export function isEnrolled(session: KabSession, user: StoredUser): boolean {
  let keys = listKeys.get(session.allowedStudents);
  if (!keys) listKeys.set(session.allowedStudents, (keys = new Set(session.allowedStudents.map(studentKey))));
  // An email typed as a registration number counts for nothing: it could be a classmate's.
  const number = user.universityId && !user.universityId.includes('@') ? studentKey(user.universityId) : null;
  return keys.has(studentKey(user.email)) || (number !== null && keys.has(number));
}

/** Where this person stands with this session. Null is someone who is not signed in. */
export function entryFor(session: KabSession, user: StoredUser | null): SessionEntry {
  if (user && isSessionOrganizer(user, session)) return 'in';
  const lists = store.state.entry?.[session.id];
  if (session.isPrivateClass) {
    if (!user) return 'sign-in';
    if (!isEnrolled(session, user)) return 'not-enrolled';
    return lists?.removed.includes(user.id) ? 'removed' : 'in';
  }
  if (user && lists?.removed.includes(user.id)) return 'removed';
  if (session.requireApproval === false) return 'in';
  if (!user) return 'sign-in';
  if (lists?.accepted.includes(user.id)) return 'in';
  return lists?.declined.includes(user.id) ? 'declined' : 'ask';
}

/** A class does not open for people who are not on its list, not even to ask. */
export function canOpenSession(session: KabSession, user: StoredUser | null): boolean {
  return !session.isPrivateClass || !['sign-in', 'not-enrolled'].includes(entryFor(session, user));
}

/** Why someone cannot open a class, in words that say what to do about it. */
export function refusalMessage(session: KabSession, user: StoredUser | null): string {
  if (!user) return 'This class is only for enrolled students. Sign in, and you come straight in if you are on its list.';
  const number = user.universityId
    ? `Your account has registration number ${user.universityId}.`
    : 'Your account has no registration number. You can add it on your Profile page.';
  return `You are not on the list of this class. ${number} Ask ${session.hostName} to add your number or your email to the list.`;
}

function listsFor(sessionId: string): EntryLists {
  return ((store.state.entry ??= {})[sessionId] ??= { accepted: [], declined: [], removed: [] });
}

/** The organizer's latest decision about a person replaces the earlier one. The caller saves the store, then tells people. */
export function recordDecision(sessionId: string, userId: string, decision: keyof EntryLists): void {
  const lists = listsFor(sessionId);
  for (const name of ['accepted', 'declined', 'removed'] as const) lists[name] = lists[name].filter((id) => id !== userId);
  lists[decision].push(userId);
}

/** Once anyone may come in, an earlier "no" to a request means nothing. People who were removed stay out. */
export function forgetDeclined(sessionId: string): void {
  listsFor(sessionId).declined = [];
}
