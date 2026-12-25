// Classrooms: rooms that are made once and stay open.
// Registered from server.ts. Data lives in store.state.classrooms, which is missing in older data files.
import { canOpenSession, isSessionOrganizer } from './access';
import type { RouteDeps } from './deps';
import { recordStudy } from './rewards';
import { mountShelf } from './shelf';
import { store } from './store';

export interface ClassroomsData {}

export function classroomsData(): ClassroomsData {
  return (store.state.classrooms ??= {});
}

export function registerClassroomRoutes(deps: RouteDeps): void {
  const find = (id: string) => store.state.sessions.find((s) => s.id === id && s.mode === 'CLASS');
  mountShelf(deps, {
    path: '/api/classrooms/:id/shelf',
    keyOf: (id) => (find(id) ? `class:${id}` : null),
    mayRead: (user, id) => canOpenSession(find(id)!, user),
    mayAdd: (user, id) => Boolean(user && isSessionOrganizer(user, find(id))),
    onFirstOpen: (user) => recordStudy(user.id, 'notes'),
  });
}
