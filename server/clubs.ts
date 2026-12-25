// Clubs: members, their records and votes.
// Registered from server.ts. Data lives in store.state.clubs, which is missing in older data files.
import type { RouteDeps } from './deps';
import { store } from './store';

export interface ClubsData {}

export function clubsData(): ClubsData {
  return (store.state.clubs ??= {});
}

/** Is this person a member of the club? Used by classrooms that are open to a club. */
export function isClubMember(slug: string, userId: string): boolean {
  return (store.state.communityFollows[slug] ?? []).includes(userId);
}

export function registerClubRoutes(_deps: RouteDeps): void {}
