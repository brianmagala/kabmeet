// Classrooms: rooms that are made once and stay open.
// Registered from server.ts. Data lives in store.state.classrooms, which is missing in older data files.
import type { RouteDeps } from './deps';
import { store } from './store';

export interface ClassroomsData {}

export function classroomsData(): ClassroomsData {
  return (store.state.classrooms ??= {});
}

export function registerClassroomRoutes(_deps: RouteDeps): void {}
