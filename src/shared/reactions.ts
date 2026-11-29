/*
 * One list of reactions for the browser AND the server (Task 9).
 * The server refuses anything not in this list, so a script cannot invent reactions.
 * Do not use the 🇺🇬 flag: Windows shows it as the letters "UG".
 */

export type ReactionGroup = 'classic' | 'campus' | 'tech' | 'pride';

export interface Reaction {
  emoji: string;
  label: string;
  group: ReactionGroup;
}

export const REACTION_GROUPS: ReadonlyArray<{ id: Exclude<ReactionGroup, 'classic'>; label: string }> = [
  { id: 'campus', label: 'Campus life' },
  { id: 'tech', label: 'Tech and AI club' },
  { id: 'pride', label: 'Kabale and Africa pride' },
];

export const REACTIONS: readonly Reaction[] = [
  // Quick bar (first 8)
  { emoji: '❤️', label: 'Like', group: 'classic' },
  { emoji: '🔥', label: 'Fire', group: 'classic' },
  { emoji: '👏', label: 'Clap', group: 'classic' },
  { emoji: '🙌', label: 'Celebrate', group: 'classic' },
  { emoji: '😂', label: 'Laugh', group: 'classic' },
  { emoji: '😮', label: 'Wow', group: 'classic' },
  { emoji: '🚀', label: 'Launch', group: 'classic' },
  { emoji: '💯', label: '100', group: 'classic' },
  // Campus life
  { emoji: '🎓', label: 'Graduate', group: 'campus' },
  { emoji: '📚', label: 'Study', group: 'campus' },
  { emoji: '☕', label: 'Coffee break', group: 'campus' },
  { emoji: '🎒', label: 'First day', group: 'campus' },
  { emoji: '🙋', label: 'I have a question', group: 'campus' },
  { emoji: '🏆', label: 'Win', group: 'campus' },
  { emoji: '🤝', label: 'Collab', group: 'campus' },
  { emoji: '📝', label: 'Taking notes', group: 'campus' },
  // Tech and AI club
  { emoji: '🧠', label: 'Big brain', group: 'tech' },
  { emoji: '💻', label: 'Code', group: 'tech' },
  { emoji: '🤖', label: 'AI', group: 'tech' },
  { emoji: '💡', label: 'Idea', group: 'tech' },
  { emoji: '🐛', label: 'Bug found', group: 'tech' },
  { emoji: '✅', label: 'Shipped', group: 'tech' },
  // Kabale and Africa pride
  { emoji: '⛰️', label: 'Hills', group: 'pride' },
  { emoji: '🦍', label: 'Gorilla', group: 'pride' },
  { emoji: '🌍', label: 'Africa', group: 'pride' },
] as const;

/** The eight shown in the quick bar. */
export const QUICK_REACTIONS: readonly Reaction[] = REACTIONS.filter((r) => r.group === 'classic');

const ALLOWED = new Set(REACTIONS.map((r) => r.emoji));
export const isAllowedReaction = (emoji: unknown): emoji is string => typeof emoji === 'string' && ALLOWED.has(emoji);
export const reactionLabel = (emoji: string): string => REACTIONS.find((r) => r.emoji === emoji)?.label ?? 'Reaction';

/** Most floating emojis (and stickers) on screen at once. Older ones are dropped. */
export const MAX_FLOATING = 30;

/** Each person may send about this many reactions or stickers per second. */
export const BURSTS_PER_SECOND = 5;

/**
 * Sliding one-second window. Pass the person's recent timestamps; returns true (and records `now`)
 * when another reaction is allowed. Mutates and trims `stamps`.
 */
export function allowBurst(stamps: number[], now: number, perSecond: number = BURSTS_PER_SECOND): boolean {
  while (stamps.length > 0 && now - stamps[0] >= 1000) stamps.shift();
  if (stamps.length >= perSecond) return false;
  stamps.push(now);
  return true;
}
