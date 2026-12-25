/*
 * Emotes: tiny pictures inside a line of chat, written as :code:. Files live in public/emotes/<code>.svg.
 * A message keeps the text (":shipit:"), and the browser draws the picture.
 */

export interface EmoteDef {
  /** Small letters and numbers only, without the colons. */
  code: string;
  label: string;
  /** One of EMOTE_GROUPS. */
  group: string;
  tags: readonly string[];
}

export const EMOTE_GROUPS: ReadonlyArray<{ id: string; label: string }> = [{ id: 'code', label: 'Code' }];

export const EMOTES: readonly EmoteDef[] = [
  { code: 'shipit', label: 'Ship it', group: 'code', tags: ['rocket', 'launch'] },
  { code: 'bug', label: 'Bug', group: 'code', tags: ['error', 'insect'] },
] as const;

const BY_CODE = new Map(EMOTES.map((e) => [e.code, e]));
export const getEmote = (code: string): EmoteDef | undefined => BY_CODE.get(code.toLowerCase());
export const emoteUrl = (code: string): string => `/emotes/${code}.svg`;
