import type { ChatAudience } from '../shared/chat';
import type { ClassroomDetails } from '../shared/classrooms';
import type { StreamDetails } from '../shared/kabstream';

export type UserRole =
  | 'VISITOR'
  | 'MEMBER'
  | 'SPEAKER'
  | 'MODERATOR'
  | 'HOST'
  | 'LECTURER'
  | 'ADMIN';

export type SessionStatus = 'LIVE' | 'UPCOMING' | 'REPLAY';
export type SessionMode = 'WATCH' | 'ROOM' | 'CLASS';
export type SessionContentType =
  | 'ML_AI'
  | 'CODING_JAM'
  | 'CLOUD_INFRA'
  | 'COMMUNITY_TALK'
  | 'CLASS_SEMINAR';

export interface AuthUser {
  id: string;
  email: string;
  universityId: string | null;
  fullName: string;
  nickname?: string | null;
  department: string | null;
  avatarUrl?: string | null;
  role: UserRole;
  createdAt: string;
}

export interface Community {
  id: string;
  slug: string;
  name: string;
  description: string;
  accentColor: 'deep-green' | 'kab-blue';
  memberCount: number;
  isFollowing?: boolean;
}

export interface CommunityPost {
  id: string;
  communitySlug: string;
  authorName: string;
  authorRole: UserRole;
  title: string;
  body: string;
  createdAt: string;
}

/**
 * Where a person stands with a session. Only people who are 'in' receive what happens inside it.
 * 'ask' and 'declined' may send a request, 'removed' may ask to come back, 'not-enrolled' is for classes.
 */
export type SessionEntry = 'in' | 'sign-in' | 'ask' | 'declined' | 'removed' | 'not-enrolled';

export interface KabSession {
  id: string;
  title: string;
  description: string;
  communitySlug: string;
  communityName: string;
  hostId: string;
  hostName: string;
  hostAvatarUrl?: string | null;
  status: SessionStatus;
  mode: SessionMode;
  contentType?: SessionContentType;
  scheduledAt: string;
  startedAt: string | null;
  thumbnailUrl: string;
  viewerCount: number;
  peakViewers: number;
  attendeeCount?: number;
  isPrivateClass: boolean;
  /** False: anyone comes straight in. True or missing: the organizer accepts each person. Classes use their list. */
  requireApproval?: boolean;
  courseCode: string | null;
  /** The class list. The server sends it to the organizer only. */
  allowedStudents: string[];
  canJoin?: boolean;
  /** Where the person who asked for this session stands with it. */
  entry?: SessionEntry;
  reminded?: boolean;
  replayDurationSec?: number;
  hasRecording?: boolean;
  isInteractive?: boolean;
  hasQa?: boolean;
  /** Only for Kabstream streams (server/kabstream.ts). */
  stream?: StreamDetails;
  /** Only for classrooms that stay open (server/classrooms.ts). */
  classroom?: ClassroomDetails;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  text: string;
  stickerId?: string;
  gifId?: string;
  /** The message this one answers, as it was at that moment. Name and text are empty once that message is deleted. */
  replyTo?: { id: string; userId?: string; userName: string; text: string };
  /** Bytes the sender spent to highlight the message (server/rewards.ts). */
  cheer?: number;
  /** The sender organizes this session, or was on stage in the room. */
  fromHost?: boolean;
  onStage?: boolean;
  pinned?: boolean;
  upvotes: number;
  /** You like this one. */
  liked?: boolean;
  /** Made by the browser that sent it, so a message that is sent again after a lost connection stays one message. */
  nonce?: string;
  createdAt: string;
}

/** A message of this browser that the server has not confirmed yet. */
export interface OutgoingMessage {
  nonce: string;
  text?: string;
  stickerId?: string;
  gifId?: string;
  cheer?: number;
  replyTo?: ChatMessage['replyTo'];
  /** Why the server did not take it. */
  refused?: string;
}

/** What the chat of a session allows, and where this person stands in it. */
export interface ChatStanding {
  links: ChatAudience;
  /** Stickers and moving pictures. */
  pictures: ChatAudience;
  /** May pin and delete messages, pause people and change the settings. */
  helper: boolean;
  /** Member of the club, or a student of the class. */
  member: boolean;
  /** Sticker packs this person cannot use yet. */
  lockedPacks: string[];
  /** Paused by a helper: for how many ms still, or for the whole session. */
  quietMs?: number | 'session';
  /** Slow mode: the next message may go out in so many ms. */
  waitMs?: number;
  /** Everyone who is paused. Only helpers get this. */
  paused?: Array<{ userId: string; name: string; quietMs: number | 'session' }>;
}

export interface QaQuestion {
  id: string;
  sessionId: string;
  authorId: string;
  authorName: string;
  text: string;
  upvoterIds: string[];
  answered: boolean;
  createdAt: string;
}

export interface PollOption {
  id: string;
  label: string;
  voterIds: string[];
}

export interface LivePoll {
  id: string;
  sessionId: string;
  question: string;
  options: PollOption[];
  closed: boolean;
  createdAt: string;
}

export interface WorkspaceTask {
  id: string;
  title: string;
  assignee: string;
  done: boolean;
}

export interface SessionWorkspace {
  notes: string;
  codeLanguage: 'python' | 'typescript' | 'bash';
  code: string;
  tasks: WorkspaceTask[];
}

export interface CaptionLine {
  id: string;
  speakerName: string;
  text: string;
  timestamp: string;
}

export interface RoomParticipant {
  clientId: string;
  userId: string;
  fullName: string;
  role: UserRole;
  micOn: boolean;
  camOn: boolean;
  screenSharing: boolean;
  sharedSlideUrl?: string | null;
  isSpeaker: boolean;
  handRaised: boolean;
  mutedByHost: boolean;
  speaking: boolean;
}

export interface WaitingGuest {
  clientId: string;
  userId: string;
  fullName: string;
  requestedAt: string;
  /** What the organizer decided about this person earlier in the same session. */
  before?: 'declined' | 'removed';
}

/** People who are not in get the first part with real values, and the rest empty. */
export interface SessionRealtimeState {
  sessionId: string;
  entry: SessionEntry;
  /** The organizer (or an admin) is connected and can see requests. */
  organizerHere: boolean;
  waitingCount: number;
  viewerCount: number;
  peakViewers: number;
  chatLocked: boolean;
  slowModeSeconds: number;
  blockedWords: string[];
  endedForAll: boolean;
  requireApproval?: boolean;
  pinnedMessageId: string | null;
  /** The newest ones, and the pinned one even when it is older. */
  messages: ChatMessage[];
  chat: ChatStanding;
  /** Filled in by the page (useSessionRealtime). */
  outbox?: OutgoingMessage[];
  questions: QaQuestion[];
  polls: LivePoll[];
  workspace: SessionWorkspace;
  captions: CaptionLine[];
  participants: RoomParticipant[];
  /** Everyone who is waiting for the organizer; only your own request for someone at the door; empty for the rest. */
  waitingRoom: WaitingGuest[];
}

export interface AttendanceRecord {
  id: string;
  classId: string;
  userId: string;
  universityId: string;
  fullName: string;
  email: string;
  joinedAt: string;
  lastSeenAt: string;
  durationSeconds: number;
}

export interface ModerationReport {
  id: string;
  sessionId: string;
  sessionTitle: string;
  reporterName: string;
  reason: string;
  status: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
}

export interface RoleAuditEntry {
  id: string;
  targetName: string;
  actorName: string;
  previousRole: UserRole;
  newRole: UserRole;
  createdAt: string;
}

export interface SiteFooterConfig {
  tagline: string;
  docsLabel: string;
  docsUrl: string;
  githubLabel: string;
  githubUrl: string;
  contactEmail: string;
  contactPhone: string;
  campusLocation: string;
  updatedAt?: string;
}

