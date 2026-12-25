// The shelf of a classroom or a club: books, slides, notes and links, and who opened them.
// A part of the server that has shelves calls mountShelf with its own rules for reading and adding.
// Files lie in <data folder>/files under a random name. The name people gave is only sent back, never used as a path.
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';
import {
  FILE_TYPES,
  MAX_FILE_MB,
  MAX_SHELF_ITEMS,
  MAX_SHELF_MB,
  fileExtension,
  type ShelfItem,
  type ShelfResponse,
} from '../src/shared/shelf';
import type { AuthedRequest, RouteDeps } from './deps';
import { DATA_DIR, store, type StoredUser } from './store';

const FILES_DIR = path.join(DATA_DIR, 'files');
const MB = 1024 * 1024;
const readBody = express.raw({ type: () => true, limit: `${MAX_FILE_MB}mb` });

export interface StoredShelfItem extends Omit<ShelfItem, 'opened' | 'openedCount' | 'addedByName'> {
  addedBy: string;
  addedByName: string;
  /** userId -> when they opened it first. */
  openedBy: Record<string, string>;
}

const itemsOf = (key: string): StoredShelfItem[] => ((store.state.shelves ??= {})[key] ??= []);

/** What this person opened on a shelf, for the records of a club or a class. */
export function openedFrom(key: string, userId: string): Array<{ itemId: string; at: string }> {
  return (store.state.shelves?.[key] ?? []).flatMap((i) => (i.openedBy[userId] ? [{ itemId: i.id, at: i.openedBy[userId] }] : []));
}

const words = (max: number) => z.string().trim().min(1).max(max);
const details = { title: words(140), group: z.string().trim().max(60).default('') };
const linkSchema = z.object({
  ...details,
  url: z.string().trim().max(2000).url().refine((u) => /^https?:\/\//i.test(u), 'The link must start with http:// or https://.'),
});
const fileSchema = z.object({ ...details, name: words(180) });
const editSchema = z.object({ title: words(140), group: z.string().trim().max(60) });

/** Does the content look like what the name says? A web page called notes.pdf is refused. */
function looksLike(ext: string, data: Buffer): boolean {
  const starts = (...bytes: number[]) => bytes.every((b, i) => data[i] === b);
  if (ext === 'pdf') return data.subarray(0, 1024).includes('%PDF-');
  if (ext === 'png') return starts(0x89, 0x50, 0x4e, 0x47);
  if (ext === 'jpg' || ext === 'jpeg') return starts(0xff, 0xd8, 0xff);
  if (ext === 'gif') return data.subarray(0, 4).toString('latin1') === 'GIF8';
  if (ext === 'webp') return data.subarray(0, 4).toString('latin1') === 'RIFF' && data.subarray(8, 12).toString('latin1') === 'WEBP';
  if (['doc', 'ppt', 'xls'].includes(ext)) return starts(0xd0, 0xcf, 0x11, 0xe0);
  if (FILE_TYPES[ext]?.mime.startsWith('text/')) return !data.includes(0);
  return starts(0x50, 0x4b); // the newer office files, e-books and archives are all zip files
}

export interface ShelfRules {
  /** The address, with one `:id`: '/api/classrooms/:id/shelf'. */
  path: string;
  /** The name of the shelf in the data ('class:<id>'), or null when there is no such place. */
  keyOf: (id: string) => string | null;
  mayRead: (user: StoredUser | null, id: string) => boolean;
  mayAdd: (user: StoredUser | null, id: string) => boolean;
  /** Someone opened something for the first time. */
  onFirstOpen?: (user: StoredUser, id: string, item: StoredShelfItem) => void;
}

export function mountShelf({ app, requireAuth, optionalUser, rateLimit }: RouteDeps, rules: ShelfRules): void {
  const perPerson = (req: Request) => (req as AuthedRequest).authUser?.id ?? '';
  const addLimit = rateLimit('shelf-add', 120, 60 * 60 * 1000, perPerson);

  /** The shelf this request is about, or null after the refusal was sent. */
  const enter = (req: Request, res: Response, need: 'mayRead' | 'mayAdd') => {
    const id = String(req.params.id);
    const key = rules.keyOf(id);
    const user = optionalUser(req);
    if (!key || !rules.mayRead(user, id)) {
      res.status(key ? 403 : 404).json({ message: key ? 'You cannot open this shelf.' : 'This shelf does not exist.' });
      return null;
    }
    if (need === 'mayAdd' && !rules.mayAdd(user, id)) {
      res.status(403).json({ message: 'Only the people who run this place can change its shelf.' });
      return null;
    }
    return { id, key, user, items: itemsOf(key) };
  };

  const view = (item: StoredShelfItem, user: StoredUser | null, canAdd: boolean): ShelfItem => {
    const { openedBy, addedBy: _addedBy, ...rest } = item;
    return { ...rest, opened: Boolean(user && openedBy[user.id]), ...(canAdd ? { openedCount: Object.keys(openedBy).length } : {}) };
  };

  const add = (res: Response, at: { key: string; user: StoredUser | null; items: StoredShelfItem[] }, item: Partial<StoredShelfItem>) => {
    const created = {
      id: randomUUID(),
      ...item,
      addedBy: at.user!.id,
      addedByName: at.user!.fullName,
      addedAt: new Date().toISOString(),
      openedBy: {},
    } as StoredShelfItem;
    at.items.push(created);
    store.save();
    res.status(201).json({ item: view(created, at.user, true) });
  };

  const isFull = (res: Response, items: StoredShelfItem[], extraBytes = 0): boolean => {
    const bytes = items.reduce((sum, i) => sum + (i.bytes ?? 0), extraBytes);
    if (items.length < MAX_SHELF_ITEMS && bytes <= MAX_SHELF_MB * MB) return false;
    res.status(409).json({ message: 'This shelf is full. Remove something old first.' });
    return true;
  };

  app.get(rules.path, (req, res) => {
    const at = enter(req, res, 'mayRead');
    if (!at) return;
    const canAdd = rules.mayAdd(at.user, at.id);
    const body: ShelfResponse = { items: at.items.map((i) => view(i, at.user, canAdd)), canAdd };
    res.json(body);
  });

  app.post(`${rules.path}/links`, requireAuth, addLimit, (req, res) => {
    const at = enter(req, res, 'mayAdd');
    if (!at) return;
    const parsed = linkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? 'Give the link a title and an address.' });
      return;
    }
    if (isFull(res, at.items)) return;
    add(res, at, { kind: 'link', ...parsed.data });
  });

  // The file is the body of the request. Title, group and file name are in the address: ?title=…&group=…&name=notes.pdf
  // Permission comes first, so a stranger cannot make the server read 25 MB.
  app.post(
    `${rules.path}/files`,
    requireAuth,
    addLimit,
    (req, res, next) => {
      if (enter(req, res, 'mayAdd')) next();
    },
    (req, res, next) => {
      readBody(req, res, (err?: unknown) => {
        if (err) res.status(413).json({ message: `A file can be up to ${MAX_FILE_MB} MB. Make it smaller, or add a link to it.` });
        else next();
      });
    },
    async (req, res) => {
      const at = enter(req, res, 'mayAdd');
      if (!at) return;
      const parsed = fileSchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ message: 'Give the file a title.' });
        return;
      }
      const data: Buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const { title, group, name } = parsed.data;
      const ext = fileExtension(name);
      if (!FILE_TYPES[ext]) {
        res.status(415).json({ message: 'This kind of file cannot go on the shelf. PDF, slides, documents, pictures, code and zip files can.' });
        return;
      }
      if (data.length === 0 || !looksLike(ext, data)) {
        res.status(415).json({ message: `This file does not look like a real .${ext} file. Open it once to check it, then try again.` });
        return;
      }
      if (isFull(res, at.items, data.length)) return;
      const id = randomUUID();
      try {
        await fs.mkdir(FILES_DIR, { recursive: true });
        await fs.writeFile(path.join(FILES_DIR, id), data);
      } catch (err) {
        console.error('[kabmeet] could not save an uploaded file:', err);
        await fs.rm(path.join(FILES_DIR, id), { force: true }).catch(() => {});
        res.status(507).json({ message: 'The server could not save the file. Tell the person who runs Kabmeet that the disk may be full.' });
        return;
      }
      add(res, at, { id, kind: 'file', title, group, fileName: name.replace(/[\\/\u0000-\u001f]/g, '_'), bytes: data.length });
    },
  );

  app.patch(`${rules.path}/:itemId`, requireAuth, (req, res) => {
    const at = enter(req, res, 'mayAdd');
    if (!at) return;
    const item = at.items.find((i) => i.id === req.params.itemId);
    const parsed = editSchema.safeParse(req.body);
    if (!item || !parsed.success) {
      res.status(item ? 400 : 404).json({ message: item ? 'Give it a title.' : 'This is not on the shelf any more.' });
      return;
    }
    Object.assign(item, parsed.data);
    store.save();
    res.json({ item: view(item, at.user, true) });
  });

  app.delete(`${rules.path}/:itemId`, requireAuth, async (req, res) => {
    const at = enter(req, res, 'mayAdd');
    if (!at) return;
    const index = at.items.findIndex((i) => i.id === req.params.itemId);
    if (index >= 0) {
      const [gone] = at.items.splice(index, 1);
      store.save();
      if (gone!.kind === 'file') await fs.rm(path.join(FILES_DIR, gone!.id), { force: true }).catch(() => {});
    }
    res.json({ ok: true });
  });

  /** Opens the file or the link, and remembers that this person opened it. */
  app.get(`${rules.path}/:itemId/open`, (req, res) => {
    const at = enter(req, res, 'mayRead');
    if (!at) return;
    const item = at.items.find((i) => i.id === req.params.itemId);
    if (!item) {
      res.status(404).json({ message: 'This is not on the shelf any more.' });
      return;
    }
    if (at.user && !item.openedBy[at.user.id]) {
      item.openedBy[at.user.id] = new Date().toISOString();
      store.save();
      rules.onFirstOpen?.(at.user, at.id, item);
    }
    if (item.kind === 'link') {
      res.redirect(item.url!);
      return;
    }
    const type = FILE_TYPES[fileExtension(item.fileName!)]!;
    res.setHeader('Content-Type', type.mime);
    res.setHeader('Cache-Control', 'private, max-age=0, must-revalidate');
    res.setHeader(
      'Content-Disposition',
      `${type.inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(item.fileName!).replace(/'/g, '%27')}`,
    );
    res.sendFile(item.id, { root: FILES_DIR, dotfiles: 'allow' }, (err) => {
      if (err && !res.headersSent) res.status(404).json({ message: 'The file is missing on the server.' });
    });
  });
}
