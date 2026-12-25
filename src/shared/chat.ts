/*
 * What the browser and the server both know about the chat: sizes, amounts, and how the text of a message is read.
 * A message is plain text. parseMessage() finds the code, links, emotes and names in it, and the page draws them.
 */
import { getEmote } from './emotes';

/** Normal text. Code may be longer, but the text around it may not. */
export const MAX_TEXT = 500;
export const MAX_CODE = 4000;

/** Bytes that highlight a message. */
export const CHEERS = [32, 128, 512] as const;
export type Cheer = (typeof CHEERS)[number];

/** Seconds between two messages of one person. */
export const SLOW_MODE_STEPS = [0, 5, 10, 30, 60] as const;

/** How long a helper can pause someone. */
export const PAUSE_MINUTES = [1, 5, 30] as const;

/** One moving picture for each person in this time. */
export const GIF_GAP_MS = 20_000;

/** Who may send something. Helpers always may: the organizer, hosts, lecturers, moderators and admins. */
export const CHAT_AUDIENCES = ['everyone', 'members', 'helpers'] as const;
export type ChatAudience = (typeof CHAT_AUDIENCES)[number];

export type MessagePart =
  | { kind: 'text'; text: string }
  | { kind: 'emote'; code: string; text: string }
  | { kind: 'link'; href: string; text: string }
  | { kind: 'mention'; name: string; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'block'; language: string; text: string };

/** ```python … ``` The language counts only when the code starts on the next line. An open block runs to the end. */
const BLOCK = /```(?:([\w+#.-]{1,20})[ \t]*\n)?([\s\S]*?)(?:```|$)/g;
const INLINE = /`([^`\n]+)`(?!`)|((?:https?:\/\/|www\.)[^\s<>`]+)|:([a-z0-9-]{2,24}):|@/gi;
const WORD = /[\p{L}\p{N}_]/u;

/** `names` are the people of this chat, so that "@Amina Tumwine" is one mention and "@dataclass" is none. */
export function parseMessage(text: string, names: readonly string[] = []): MessagePart[] {
  const parts: MessagePart[] = [];
  let at = 0;
  for (const m of text.matchAll(BLOCK)) {
    const code = m[2]!.replace(/^\n|\s+$/g, '');
    if (!code) continue;
    parseLine(text.slice(at, m.index).replace(/\n$/, ''), names, parts);
    parts.push({ kind: 'block', language: m[1] ?? '', text: code });
    at = m.index + m[0].length;
    if (text[at] === '\n') at += 1;
  }
  parseLine(text.slice(at), names, parts);
  return parts;
}

function parseLine(text: string, names: readonly string[], parts: MessagePart[]): void {
  let done = 0;
  const add = (from: number, length: number, part: MessagePart) => {
    if (from > done) parts.push({ kind: 'text', text: text.slice(done, from) });
    parts.push(part);
    done = from + length;
  };
  for (const m of text.matchAll(INLINE)) {
    if (m.index < done) continue;
    if (m[1] !== undefined) add(m.index, m[0].length, { kind: 'code', text: m[1] });
    else if (m[2] !== undefined) {
      const link = readLink(m[2]);
      if (link) add(m.index, link.length, { kind: 'link', href: link.href, text: link.shown });
    } else if (m[3] !== undefined) {
      const emote = getEmote(m[3]);
      if (emote) add(m.index, m[0].length, { kind: 'emote', code: emote.code, text: m[0] });
    } else if (m.index === 0 || !WORD.test(text[m.index - 1]!)) {
      const name = nameAt(text, m.index + 1, names);
      if (name) add(m.index, 1 + name.length, { kind: 'mention', name: name.person, text: text.slice(m.index, m.index + 1 + name.length) });
    }
  }
  if (done < text.length) parts.push({ kind: 'text', text: text.slice(done) });
}

/** The person whose name starts here: the whole name, or only the first word of it. The longest one wins. */
function nameAt(text: string, from: number, names: readonly string[]): { person: string; length: number } | null {
  let best: { person: string; length: number } | null = null;
  for (const person of names) {
    for (const written of [person, person.split(/\s+/)[0]!]) {
      if (written.length < 2 || written.length <= (best?.length ?? 0)) continue;
      const end = from + written.length;
      if (text.slice(from, end).toLowerCase() !== written.toLowerCase()) continue;
      if (end < text.length && WORD.test(text[end]!)) continue;
      best = { person, length: written.length };
    }
  }
  return best;
}

/** The address a link really goes to: `shown` always starts with the real domain, whatever the text pretends. */
function readLink(raw: string): { href: string; shown: string; length: number } | null {
  let address = raw.replace(/[.,;:!?'"”’…]+$/, '');
  // "(see https://example.org/a)" ends before the bracket, "…/wiki/Tree_(graph)" does not.
  while (address.endsWith(')') && address.split(')').length > address.split('(').length) address = address.slice(0, -1);
  try {
    const url = new URL(/^www\./i.test(address) ? `https://${address}` : address);
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null;
    const rest = `${url.pathname === '/' ? '' : url.pathname}${url.search}${url.hash}`;
    let readable = rest;
    try {
      readable = decodeURI(rest);
    } catch {
      // Not valid percent codes: shown as they are.
    }
    return { href: url.href, shown: url.host + (readable.length > 42 ? `${readable.slice(0, 41)}…` : readable), length: address.length };
  } catch {
    return null;
  }
}

export const hasLink = (text: string): boolean => parseMessage(text).some((p) => p.kind === 'link');

/** How long a message is, against its limit. With code in it the whole message counts, otherwise the text. */
export function measureMessage(text: string): { length: number; max: number; tooLong: boolean } {
  const parts = parseMessage(text);
  if (!parts.some((p) => p.kind === 'block')) return { length: text.length, max: MAX_TEXT, tooLong: text.length > MAX_TEXT };
  const around = text.replace(BLOCK, '').length;
  if (around > MAX_TEXT) return { length: around, max: MAX_TEXT, tooLong: true };
  return { length: text.length, max: MAX_CODE, tooLong: text.length > MAX_CODE };
}

/**
 * The same text without things that would spoil the chat for others: hidden direction marks (they can make a link look
 * like another one), towers of accents, and pages of empty lines.
 */
export function tidyMessage(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
    .replace(/(\p{M}{3})\p{M}+/gu, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Is there anything to see? Spaces and invisible characters alone are not a message. */
export const isBlank = (text: string): boolean => !/[\p{L}\p{N}\p{P}\p{S}]/u.test(text);

/** "18 s", "4 min", "1 h": how long still, rounded up. */
export function shortWait(ms: number): string {
  const seconds = Math.max(1, Math.ceil(ms / 1000));
  if (seconds < 100) return `${seconds} s`;
  const minutes = Math.ceil(seconds / 60);
  return minutes < 100 ? `${minutes} min` : `${Math.ceil(minutes / 60)} h`;
}
