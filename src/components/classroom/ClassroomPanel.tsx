import type { KabSession, SessionRealtimeState } from '../../types/kabmeet';
import { Shelf } from '../shelf/Shelf';

/** The desk of a classroom, beside the lecture: books, files and the timetable. Fills the height it is given. */
export function ClassroomPanel({
  session,
}: {
  session: KabSession;
  state: SessionRealtimeState | null;
  emit: (event: string, payload?: Record<string, unknown>) => void;
  isStaff: boolean;
}) {
  return <Shelf api={`/api/classrooms/${session.id}/shelf`} emptyText="The lecturer puts slides, books and links here." />;
}
