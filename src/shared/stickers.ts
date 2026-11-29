/*
 * Drawn stickers (Task 9C). Files live in public/stickers and are made by scripts/make-stickers.mjs.
 * The server accepts only these ids, and sets the chat text from `label` itself.
 */

export interface StickerDef {
  id: string;
  label: string;
}

export const STICKERS: readonly StickerDef[] = [
  { id: 'great-talk', label: 'Great talk' },
  { id: 'mind-blown', label: 'Mind blown' },
  { id: 'slides-please', label: 'Slides please' },
  { id: 'louder-please', label: 'Louder please' },
  { id: 'need-a-break', label: 'Need a break' },
  { id: 'thank-you', label: 'Thank you' },
  { id: 'ship-it', label: 'Ship it' },
  { id: 'kabale-hills', label: 'Kabale hills' },
  { id: 'indabax', label: 'IndabaX' },
  { id: 'kab-ai', label: 'KAB AI' },
  { id: 'cheers', label: 'Cheers' },
  { id: 'well-done', label: 'Well done' },
] as const;

export const getSticker = (id: unknown): StickerDef | undefined =>
  typeof id === 'string' ? STICKERS.find((s) => s.id === id) : undefined;

export const stickerUrl = (id: string): string => `/stickers/${id}.svg`;
