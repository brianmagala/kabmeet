/*
 * Clubs: members, their records and votes. Shared by the browser and the server.
 */

export interface ClubMember {
  userId: string;
  fullName: string;
  joinedAt: string;
}
