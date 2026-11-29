/*
 * Small friendly lines (Task 9B). One emoji per line, always with words, never in errors,
 * security messages, sign-in, admin tables, navigation or buttons.
 */

export interface Greeting {
  /** "Good morning, Brian" */
  text: string;
  emoji: string;
  /** Screen reader and tooltip words for the emoji. */
  emojiLabel: string;
}

/** Morning 05:00 to 11:59, afternoon 12:00 to 16:59, evening after that. Uses the hour of the date it is given. */
export function greetingFor(date: Date, name: string): Greeting {
  const hour = date.getHours();
  const who = name.trim() ? `, ${name.trim()}` : '';
  if (hour >= 5 && hour < 12) return { text: `Good morning${who}`, emoji: '☀️', emojiLabel: 'Sun' };
  if (hour >= 12 && hour < 17) return { text: `Good afternoon${who}`, emoji: '☕', emojiLabel: 'Coffee' };
  return { text: `Good evening${who}`, emoji: '🌙', emojiLabel: 'Moon' };
}

/** The first word of a person's chosen name: their nickname if they set one, else the first name. */
export function friendlyName(user: { nickname?: string | null; fullName: string } | null | undefined): string {
  if (!user) return '';
  const raw = user.nickname?.trim() || user.fullName.trim();
  return raw.split(/\s+/)[0] ?? '';
}

/** "The next session starts at 16:00." or a calm line when nothing is scheduled. */
export function nextSessionLine(sessions: ReadonlyArray<{ status: string; scheduledAt: string }>, now: Date): string {
  const next = sessions
    .filter((s) => s.status === 'UPCOMING' && new Date(s.scheduledAt).getTime() > now.getTime())
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())[0];
  if (!next) return 'Nothing is scheduled yet. Check back soon.';
  const when = new Date(next.scheduledAt);
  const time = when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const sameDay = when.toDateString() === now.toDateString();
  return sameDay
    ? `The next session starts at ${time}.`
    : `The next session starts ${when.toLocaleDateString([], { weekday: 'long' })} at ${time}.`;
}

export const MOMENTS = {
  attendanceMarked: 'You are in the register',
  sessionEnded: 'Thanks for coming',
  voteCounted: 'Vote counted',
} as const;
