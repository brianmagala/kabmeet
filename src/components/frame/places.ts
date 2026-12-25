import {
  CalendarDays,
  Flame,
  GraduationCap,
  House,
  LayoutDashboard,
  Play,
  ShieldCheck,
  UserRound,
  Users,
  Webcam,
  type LucideIcon,
} from 'lucide-react';
import type { AppRoute } from '../../lib/routes';
import type { UserRole } from '../../types/kabmeet';

export interface Place {
  route: AppRoute;
  label: string;
  /** For the bar on phones, where there is little room. */
  short?: string;
  icon: LucideIcon;
  /** Who sees it. Everybody when it is left out. The server checks every page again. */
  who?: 'person' | 'staff' | 'admin';
}

const HOME: Place = { route: 'discover', label: 'Home', icon: House };
const KABSTREAM: Place = { route: 'kabstream', label: 'Kabstream', short: 'Stream', icon: Play };
const CLASSES: Place = { route: 'classes', label: 'Classes', icon: GraduationCap, who: 'person' };
const CLUBS: Place = { route: 'communities', label: 'Clubs', icon: Users };
const EVENTS: Place = { route: 'events', label: 'Events', icon: CalendarDays };
const STREAKS: Place = { route: 'streaks', label: 'Streaks', icon: Flame, who: 'person' };

/** The row in the header, from 1024 px. */
export const HEADER_PLACES: Place[] = [HOME, KABSTREAM, CLASSES, CLUBS, EVENTS, STREAKS];

/** Pages that are needed less often. They stand in the profile menu. */
export const MENU_PLACES: Place[] = [
  { route: 'profile', label: 'Your profile', icon: UserRound, who: 'person' },
  { route: 'host-panel', label: 'Host panel', icon: LayoutDashboard, who: 'staff' },
  { route: 'admin', label: 'Admin', icon: ShieldCheck, who: 'admin' },
  { route: 'check', label: 'Check camera and sound', icon: Webcam },
];

const STAFF: UserRole[] = ['HOST', 'MODERATOR', 'LECTURER', 'ADMIN'];

export function maySee(place: Place, role: UserRole): boolean {
  if (place.who === 'person') return role !== 'VISITOR';
  if (place.who === 'staff') return STAFF.includes(role);
  if (place.who === 'admin') return role === 'ADMIN';
  return true;
}

/** Four places for the bar on phones; the fifth is "More". What has no room there stands in the menu. */
export function barPlaces(role: UserRole): Place[] {
  return role === 'VISITOR' ? [HOME, KABSTREAM, CLUBS, EVENTS] : [HOME, KABSTREAM, CLASSES, CLUBS];
}

/** One event belongs to Events, the club table to Streaks. */
export function isOpen(place: Place, route: AppRoute): boolean {
  return place.route === route || (place.route === 'events' && route === 'event') || (place.route === 'streaks' && route === 'leaderboard');
}

export const ROLE_NAMES: Record<UserRole, string> = {
  VISITOR: 'Visitor',
  MEMBER: 'Member',
  SPEAKER: 'Speaker',
  HOST: 'Host',
  MODERATOR: 'Moderator',
  LECTURER: 'Lecturer',
  ADMIN: 'Admin',
};
