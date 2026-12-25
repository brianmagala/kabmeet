import type { KabSession, SessionRealtimeState } from '../../types/kabmeet';

/** Over the room of a classroom: the lesson that is on, or the next one, and the lecturer's "Start the lesson" button. */
export function LessonBar(_props: {
  session: KabSession;
  state: SessionRealtimeState | null;
  isStaff: boolean;
  /** Load the session again after something changed. */
  onChange: () => void;
}) {
  return null;
}
