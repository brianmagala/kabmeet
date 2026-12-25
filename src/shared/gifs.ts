/*
 * Moving pictures for the chat. Files live in public/gifs: <id>.svg moves, <id>.still.svg is the same picture standing still
 * (for Data Saver and for people who asked their device for less motion). The server accepts only these ids.
 */

export interface GifDef {
  id: string;
  /** Read out by screen readers, and used as the text of the chat message. */
  label: string;
  /** One of GIF_GROUPS. */
  group: string;
  /** Extra words for the search box. */
  tags: readonly string[];
}

export const GIF_GROUPS: ReadonlyArray<{ id: string; label: string }> = [{ id: 'code', label: 'Code' }];

export const GIFS: readonly GifDef[] = [
  { id: 'it-works', label: 'It works', group: 'code', tags: ['yes', 'finally', 'green', 'test'] },
  { id: 'still-loading', label: 'Still loading', group: 'code', tags: ['wait', 'slow', 'network'] },
] as const;

export const getGif = (id: unknown): GifDef | undefined => (typeof id === 'string' ? GIFS.find((g) => g.id === id) : undefined);
export const gifUrl = (id: string): string => `/gifs/${id}.svg`;
export const gifStillUrl = (id: string): string => `/gifs/${id}.still.svg`;
