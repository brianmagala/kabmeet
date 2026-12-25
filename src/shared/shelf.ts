/*
 * A shelf holds books, slides, notes and links: of a classroom or of a club. Shared by the browser and the server.
 */

export const MAX_FILE_MB = 25;
export const MAX_SHELF_ITEMS = 300;
export const MAX_SHELF_MB = 1024;

/** What may be uploaded. `inline` opens in the browser; the rest is saved to the device. Never add html or svg: they can run code. */
export const FILE_TYPES: Record<string, { mime: string; inline?: boolean; label: string }> = {
  pdf: { mime: 'application/pdf', inline: true, label: 'PDF' },
  ppt: { mime: 'application/vnd.ms-powerpoint', label: 'Slides' },
  pptx: { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', label: 'Slides' },
  odp: { mime: 'application/vnd.oasis.opendocument.presentation', label: 'Slides' },
  doc: { mime: 'application/msword', label: 'Document' },
  docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', label: 'Document' },
  odt: { mime: 'application/vnd.oasis.opendocument.text', label: 'Document' },
  xls: { mime: 'application/vnd.ms-excel', label: 'Sheet' },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', label: 'Sheet' },
  ods: { mime: 'application/vnd.oasis.opendocument.spreadsheet', label: 'Sheet' },
  epub: { mime: 'application/epub+zip', label: 'Book' },
  zip: { mime: 'application/zip', label: 'Archive' },
  png: { mime: 'image/png', inline: true, label: 'Picture' },
  jpg: { mime: 'image/jpeg', inline: true, label: 'Picture' },
  jpeg: { mime: 'image/jpeg', inline: true, label: 'Picture' },
  webp: { mime: 'image/webp', inline: true, label: 'Picture' },
  gif: { mime: 'image/gif', inline: true, label: 'Picture' },
  ...Object.fromEntries(
    ['txt', 'md', 'csv', 'py', 'ipynb', 'java', 'c', 'h', 'cpp', 'cs', 'js', 'ts', 'php', 'sql', 'json', 'r', 'sh'].map((ext) => [
      ext,
      { mime: 'text/plain; charset=utf-8', inline: true, label: ext === 'txt' || ext === 'md' ? 'Notes' : ext === 'csv' ? 'Data' : 'Code' },
    ]),
  ),
};

export const fileExtension = (name: string): string => name.toLowerCase().match(/\.([a-z0-9]{1,5})$/)?.[1] ?? '';

/** One thing on a shelf, as a reader sees it. */
export interface ShelfItem {
  id: string;
  title: string;
  /** "Week 3", "Past papers": items with the same group stand together. */
  group: string;
  kind: 'file' | 'link';
  /** Links only. */
  url?: string;
  /** Files only. */
  fileName?: string;
  bytes?: number;
  addedByName: string;
  addedAt: string;
  /** Has the person who asks opened it? */
  opened: boolean;
  /** How many people opened it. Only for people who may add to the shelf. */
  openedCount?: number;
}

export interface ShelfResponse {
  items: ShelfItem[];
  canAdd: boolean;
}

export function sizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
