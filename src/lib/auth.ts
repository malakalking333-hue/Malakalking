import { hashText, newSalt } from './hash';
import { isLockedOut, LOCK_MESSAGE, logAttempt, registerFailure } from './protect';

/**
 * Demo authentication. There is no server: accounts and the current session are kept in
 * localStorage on this device only. It gates the UI, it is not real security.
 */
export interface Account {
  email: string;
  name: string;
  salt: string;
  hash: string;
  createdAt: number;
}

export interface Session {
  email: string;
  name: string;
}

export type AuthResult = { ok: true; session: Session } | { ok: false; error: string };

const ACCOUNTS_KEY = 'ai-arena:accounts';
const SESSION_KEY = 'ai-arena:session';
const MIN_PASSWORD = 6;

let accounts: Record<string, Account> | null = null;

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
    /* storage unavailable (private mode / sandbox): keep working in memory */
  }
}

function allAccounts(): Record<string, Account> {
  if (!accounts) accounts = read<Record<string, Account>>(ACCOUNTS_KEY, {});
  return accounts;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateCredentials(emailRaw: string, password: string): string | null {
  const email = normalizeEmail(emailRaw);
  if (!email) return 'اكتب البريد الإلكتروني';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'البريد الإلكتروني غير صحيح';
  if (password.length < MIN_PASSWORD) return `كلمة السر يجب ألا تقل عن ${MIN_PASSWORD} أحرف`;
  return null;
}

function startSession(account: Account): Session {
  const session: Session = { email: account.email, name: account.name };
  write(SESSION_KEY, session);
  return session;
}

/** Record a failed attempt and report it, replacing the message when it caused a lock. */
function fail(email: string, message: string): AuthResult {
  logAttempt(email, false);
  return { ok: false, error: registerFailure() ? LOCK_MESSAGE : message };
}

export async function register(emailRaw: string, password: string): Promise<AuthResult> {
  const invalid = validateCredentials(emailRaw, password);
  if (invalid) return { ok: false, error: invalid };
  if (isLockedOut()) return { ok: false, error: LOCK_MESSAGE };
  const email = normalizeEmail(emailRaw);
  const all = allAccounts();
  if (all[email]) return fail(email, 'هذا البريد مسجّل بالفعل — سجّل الدخول');
  const salt = newSalt();
  const account: Account = { email, name: email.split('@')[0], salt, hash: await hashText(`${salt}:${password}`), createdAt: Date.now() };
  all[email] = account;
  write(ACCOUNTS_KEY, all);
  logAttempt(email, true);
  return { ok: true, session: startSession(account) };
}

export async function login(emailRaw: string, password: string): Promise<AuthResult> {
  const invalid = validateCredentials(emailRaw, password);
  if (invalid) return { ok: false, error: invalid };
  if (isLockedOut()) return { ok: false, error: LOCK_MESSAGE };
  const email = normalizeEmail(emailRaw);
  const account = allAccounts()[email];
  if (!account) return fail(email, 'لا يوجد حساب بهذا البريد — اضغط «إنشاء حساب جديد»');
  if ((await hashText(`${account.salt}:${password}`)) !== account.hash) return fail(email, 'كلمة السر غير صحيحة');
  logAttempt(email, true);
  return { ok: true, session: startSession(account) };
}

export function loadSession(): Session | null {
  const s = read<Session | null>(SESSION_KEY, null);
  return s && typeof s.email === 'string' && typeof s.name === 'string' ? s : null;
}

export function logout(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}
