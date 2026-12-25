import type { KabSession, SessionRealtimeState } from '../../types/kabmeet';

/** The desk of a classroom, beside the lecture: books, files and the timetable. Fills the height it is given. */
export function ClassroomPanel(_props: {
  session: KabSession;
  state: SessionRealtimeState | null;
  emit: (event: string, payload?: Record<string, unknown>) => void;
  isStaff: boolean;
}) {
  return null;
}
