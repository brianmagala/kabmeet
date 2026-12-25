/*
 * The colours of the whole page can change for a moment: while someone points at a club or a kind of stream.
 * setPageTone('indabax') puts data-tone="indabax" on <html>, and the CSS of that part of the site sets the colours.
 */
export function setPageTone(tone: string | null): void {
  if (tone) document.documentElement.dataset.tone = tone;
  else delete document.documentElement.dataset.tone;
}
