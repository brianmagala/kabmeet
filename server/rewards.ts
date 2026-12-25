// Streaks, Bytes and what they unlock.
// Registered from server.ts. Data lives in store.state.rewards, which is missing in older data files.
import type { RouteDeps } from './deps';
import { store } from './store';

export interface RewardsData {}

export function rewardsData(): RewardsData {
  return (store.state.rewards ??= {});
}

export function registerRewardRoutes(_deps: RouteDeps): void {}

/** May this person send stickers of this pack? The chat asks before it accepts a sticker. */
export function mayUsePack(_userId: string, _packId: string): boolean {
  return true;
}

/** Things that count as studying. */
export type StudyAction = 'class' | 'stream' | 'hosting' | 'question' | 'notes' | 'quiz';

/**
 * This person studied today. It keeps their streak and may earn Bytes. Every part of the server calls it when something
 * really happened (notes opened, a question asked, ten minutes in class). It is safe to call often, and it saves the store itself.
 */
export function recordStudy(_userId: string, _what: StudyAction): void {}

/** Takes Bytes from a person for a highlighted message. False when they do not have enough. The caller saves the store. */
export function spendBytes(_userId: string, _bytes: number, _what: string): boolean {
  return false;
}
