/*
 * Kabstream: live streams to study with. Shared by the browser and the server.
 * A stream is a normal session (KabSession, mode 'WATCH') that also has `stream` details.
 * The streamer sends screen, camera and sound from /room/:id, viewers watch on /watch/:id.
 */

export interface StreamCategory {
  /** Also the address: /kabstream/cyber. Letters, numbers and dashes. */
  id: string;
  label: string;
  description: string;
}

export const STREAM_CATEGORIES: readonly StreamCategory[] = [
  { id: 'coding', label: 'Live coding', description: 'Build something, bugs included.' },
  { id: 'cyber', label: 'Cyber security', description: 'Labs, capture the flag and defence.' },
] as const;

export const getStreamCategory = (id: unknown): StreamCategory | undefined =>
  typeof id === 'string' ? STREAM_CATEGORIES.find((c) => c.id === id) : undefined;

export interface StreamDetails {
  category: string;
  tags: string[];
}
