/**
 * Daily free allowance, kept in this browser per account: 30 films a day of up to 20 seconds.
 * The device where the owner unlocked "owner data" with the owner code has no limit (12 hours per unlock).
 * Like everything in this site, the count lives in the visitor's browser: it is a fair-use rule,
 * not something a server enforces.
 */
export const DAILY_LIMIT = 30;
export const MAX_FREE_SECONDS = 20;

const EXPORTS = 'ai-arena:exports';
const OWNER = 'ai-arena:owner-session';

interface ExportRecord {
  at: number;
  email: string;
  seconds: number;
}

function read<T>(key: string, fallback: T): T {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return (v ?? fallback) as T;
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

const dayOf = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export function usedToday(email: string): number {
  const list = read<ExportRecord[]>(EXPORTS, []);
  if (!Array.isArray(list)) return 0;
  const today = dayOf(Date.now());
  return list.filter((r) => r && dayOf(r.at) === today && r.email === email).length;
}

export function recordExport(email: string, seconds: number): void {
  const list = read<ExportRecord[]>(EXPORTS, []);
  const all = Array.isArray(list) ? list : [];
  all.push({ at: Date.now(), email, seconds });
  write(EXPORTS, all.slice(-600));
}

export function isOwnerSession(): boolean {
  const exp = read<unknown>(OWNER, 0);
  return typeof exp === 'number' && exp > Date.now();
}

export function startOwnerSession(): void {
  write(OWNER, Date.now() + 12 * 3600 * 1000);
}

export function endOwnerSession(): void {
  try {
    localStorage.removeItem(OWNER);
  } catch {
    /* storage unavailable */
  }
}
