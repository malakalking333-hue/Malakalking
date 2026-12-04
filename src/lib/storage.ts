import type { Creation } from '../types';
import type { Quality } from './generate';

const DB_NAME = 'ai-arena';
const STORE = 'creations';
const VERSION = 1;
const PREFS_KEY = 'ai-arena:prefs:';

export interface Prefs {
  vip: boolean;
  saved: string[];
  name: string;
  autoplay: boolean;
  quality: Quality;
  /** The user confirmed being 18+ (unlocks the adults section). */
  adult: boolean;
}

export const DEFAULT_PREFS: Prefs = { vip: false, saved: [], name: 'زائر', autoplay: true, quality: '720p', adult: false };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB error'));
  });
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = run(t.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
      }),
  );
}

/** All storage calls fail softly: the app keeps working in memory (e.g. private mode). */

/** Creations belong to an account; items saved before accounts existed are claimed by the first user to sign in. */
export async function listCreations(owner: string): Promise<Creation[]> {
  try {
    const all = await tx<Creation[]>('readonly', (s) => s.getAll());
    const mine: Creation[] = [];
    for (const c of all) {
      if (c.owner === owner) {
        mine.push(c);
      } else if (!c.owner) {
        c.owner = owner;
        mine.push(c);
        void tx('readwrite', (s) => s.put(c)).catch(() => {});
      }
    }
    return mine.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function saveCreation(c: Creation): Promise<void> {
  try {
    await tx('readwrite', (s) => s.put(c));
  } catch {
    /* not persisted */
  }
}

export async function deleteCreation(id: string): Promise<void> {
  try {
    await tx('readwrite', (s) => s.delete(id));
  } catch {
    /* ignore */
  }
}

export async function clearCreations(owner: string): Promise<void> {
  try {
    const all = await tx<Creation[]>('readonly', (s) => s.getAll());
    for (const c of all) if (c.owner === owner) await tx('readwrite', (s) => s.delete(c.id));
  } catch {
    /* ignore */
  }
}

/** Preferences are stored per account. */
export function loadPrefs(email: string): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY + email);
    if (raw) return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) };
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_PREFS };
}

export function savePrefs(email: string, p: Prefs): void {
  try {
    localStorage.setItem(PREFS_KEY + email, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}
