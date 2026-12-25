/*
 * Drawn stickers (Task 9C). Files live in public/stickers and are made by scripts/make-stickers.mjs.
 * The server accepts only these ids, and sets the chat text from `label` itself.
 */

export interface StickerDef {
  id: string;
  /** Read out by screen readers, and used as the text of the chat message. */
  label: string;
  /** One of STICKER_PACKS. */
  pack: string;
  /** Extra words for the search box: moods and topics. */
  tags: readonly string[];
}

export const STICKER_PACKS: ReadonlyArray<{ id: string; label: string }> = [{ id: 'campus', label: 'Campus' }];

export const STICKERS: readonly StickerDef[] = [
  { id: 'great-talk', label: 'Great talk', pack: 'campus', tags: [] },
  { id: 'mind-blown', label: 'Mind blown', pack: 'campus', tags: [] },
  { id: 'slides-please', label: 'Slides please', pack: 'campus', tags: [] },
  { id: 'louder-please', label: 'Louder please', pack: 'campus', tags: [] },
  { id: 'need-a-break', label: 'Need a break', pack: 'campus', tags: [] },
  { id: 'thank-you', label: 'Thank you', pack: 'campus', tags: [] },
  { id: 'ship-it', label: 'Ship it', pack: 'campus', tags: [] },
  { id: 'kabale-hills', label: 'Kabale hills', pack: 'campus', tags: [] },
  { id: 'indabax', label: 'IndabaX', pack: 'campus', tags: [] },
  { id: 'kab-ai', label: 'KAB AI', pack: 'campus', tags: [] },
  { id: 'cheers', label: 'Cheers', pack: 'campus', tags: [] },
  { id: 'well-done', label: 'Well done', pack: 'campus', tags: [] },
] as const;

export const getSticker = (id: unknown): StickerDef | undefined =>
  typeof id === 'string' ? STICKERS.find((s) => s.id === id) : undefined;

export const stickerUrl = (id: string): string => `/stickers/${id}.svg`;
