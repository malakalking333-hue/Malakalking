import { OWNER } from '../data/owner';
import { hashText, newSalt } from './hash';

/**
 * Site-protection helpers. Everything here lives in this browser's localStorage: it records
 * what happens on this device and guards the owner panel. It is not a substitute for a server.
 */
export interface Attempt {
  at: number;
  email: string;
  ok: boolean;
}

export interface OwnerContacts {
  emails: string[];
  phones: string[];
}

const KEYS = {
  attempts: 'ai-arena:attempts',
  lock: 'ai-arena:lock',
  pin: 'ai-arena:owner-pin',
  pinGuard: 'ai-arena:owner-pin-guard',
  contacts: 'ai-arena:owner-contacts',
};

export const LOCK_MESSAGE = 'محاولات كثيرة غير ناجحة — انتظر دقيقة ثم حاول مجددًا';
const MAX_ATTEMPTS = 100;
const FAILS_BEFORE_LOCK = 5;
const LOCK_MS = 60_000;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

function remove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------ login attempts */

export function listAttempts(): Attempt[] {
  const all = read<Attempt[]>(KEYS.attempts, []);
  return Array.isArray(all) ? all : [];
}

export function logAttempt(email: string, ok: boolean): void {
  const next = [...listAttempts(), { at: Date.now(), email, ok }];
  write(KEYS.attempts, next.slice(-MAX_ATTEMPTS));
}

export function isLockedOut(): boolean {
  return Date.now() < read<number>(KEYS.lock, 0);
}

/** Call after a failed attempt. Returns true when this failure triggered the lock. */
export function registerFailure(): boolean {
  const now = Date.now();
  const recent = listAttempts().filter((a) => !a.ok && now - a.at < 10 * 60_000).length;
  if (recent > 0 && recent % FAILS_BEFORE_LOCK === 0) {
    write(KEYS.lock, now + LOCK_MS);
    return true;
  }
  return false;
}

/* ----------------------------------------------------------------- owner PIN */

interface PinGuard {
  fails: number;
  until: number;
}

const NO_GUARD: PinGuard = { fails: 0, until: 0 };

export function hasOwnerPin(): boolean {
  return !!read<string>(KEYS.pin, '');
}

export async function setOwnerPin(pin: string): Promise<void> {
  const salt = newSalt();
  write(KEYS.pin, `${salt}:${await hashText(`${salt}:${pin}`)}`);
  write(KEYS.pinGuard, NO_GUARD);
}

export function clearOwnerPin(): void {
  remove(KEYS.pin);
  remove(KEYS.pinGuard);
}

export type PinResult = 'ok' | 'wrong' | 'locked';

export async function checkOwnerPin(pin: string): Promise<PinResult> {
  const guard = read<PinGuard>(KEYS.pinGuard, NO_GUARD);
  if (Date.now() < (guard.until || 0)) return 'locked';
  const [salt, hash] = read<string>(KEYS.pin, '').split(':');
  if (salt && hash && (await hashText(`${salt}:${pin}`)) === hash) {
    write(KEYS.pinGuard, NO_GUARD);
    return 'ok';
  }
  const fails = (guard.fails || 0) + 1;
  write(KEYS.pinGuard, { fails, until: fails % FAILS_BEFORE_LOCK === 0 ? Date.now() + LOCK_MS : 0 });
  return 'wrong';
}

/* ----------------------------------------------------------- owner contacts */

export function ownerContacts(): OwnerContacts {
  const saved = read<OwnerContacts | null>(KEYS.contacts, null);
  if (saved && Array.isArray(saved.emails) && Array.isArray(saved.phones) && saved.emails.length > 0 && saved.phones.length > 0) return saved;
  return { emails: [...OWNER.emails], phones: [...OWNER.phones] };
}

export function hasCustomContacts(): boolean {
  return read<unknown>(KEYS.contacts, null) !== null;
}

export function saveOwnerContacts(c: OwnerContacts): void {
  write(KEYS.contacts, c);
}

export function resetOwnerContacts(): void {
  remove(KEYS.contacts);
}

/* ------------------------------------------------------------- activity log */
export interface Activity {
  at: number;
  email: string;
  kind: string;
  detail: string;
  /** Seconds since this account signed in on this device. */
  session: number;
}

const ACTIVITY_KEY = 'ai-arena:activity';
const CLOCK_KEY = 'ai-arena:session-clock';

export const ACTIVITY_NAMES: Record<string, string> = {
  login: 'تسجيل دخول',
  logout: 'تسجيل خروج',
  studio: 'فتح الاستوديو',
  film: 'كتابة فيلم',
  export: 'تصدير فيلم',
  image: 'إنشاء صورة',
  vip: 'تغيير VIP',
  publish: 'نشر',
  schedule: 'جدولة نشر',
};

export function startSessionClock(email: string): void {
  write(CLOCK_KEY, { email, at: Date.now() });
}

export function listActivities(): Activity[] {
  const all = read<Activity[]>(ACTIVITY_KEY, []);
  return Array.isArray(all) ? all : [];
}

/** Records what the visitor did, when, and how long they had been using the site (this device only). */
export function logActivity(kind: string, detail = ''): void {
  const clock = read<{ email: string; at: number }>(CLOCK_KEY, { email: '', at: Date.now() });
  const entry: Activity = { at: Date.now(), email: clock.email, kind, detail, session: Math.round((Date.now() - clock.at) / 1000) };
  write(ACTIVITY_KEY, [...listActivities(), entry].slice(-300));
}
