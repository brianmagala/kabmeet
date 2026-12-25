/*
 * Classrooms: rooms that are made once and stay open, like a lecture hall. Shared by the browser and the server.
 * A classroom is a session (KabSession, mode 'CLASS') that also has `classroom` details and never ends.
 */

export interface ClassroomDetails {
  /** The address: /classes/bcs-123. */
  slug: string;
}
