// What every part of the server gets from server.ts, so the parts do not depend on server.ts itself.
import type { Express, Request, RequestHandler } from 'express';
import type { StoredUser } from './store';

export interface RouteDeps {
  app: Express;
  requireAuth: RequestHandler;
  /** Allows ADMIN always, plus the roles given. */
  requireRoles: (...roles: StoredUser['role'][]) => RequestHandler;
  /** The signed-in person, or null for a visitor. Never rejects. */
  optionalUser: (req: Request) => StoredUser | null;
  rateLimit: (name: string, max: number, windowMs: number, who?: (req: Request) => string) => RequestHandler;
}

export type AuthedRequest = Request & { authUser?: StoredUser };
