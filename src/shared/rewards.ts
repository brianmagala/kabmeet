/*
 * Streaks and Bytes. Shared by the browser and the server.
 * Bytes are points: people earn them by learning, and spend them on stickers and highlighted messages.
 */

export interface RewardsSummary {
  /** Bytes to spend. */
  bytes: number;
  /** Sticker packs that this person cannot use yet, with the reason in plain words. */
  lockedPacks: Record<string, string>;
}
