/**
 * Error log of this device: every script error or failed promise is recorded with its
 * time and source, so an error that happens later can be found in Settings → owner data.
 */
export interface ErrorEntry {
  at: number;
  message: string;
  where: string;
  count: number;
}

const KEY = 'ai-arena:errors';
let lastToast = 0;

function read(): ErrorEntry[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? (v as ErrorEntry[]) : [];
  } catch {
    return [];
  }
}

export function listErrors(): ErrorEntry[] {
  return read();
}

export function clearErrors(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
}

/** Record an error and tell the page (at most one notice every 5 seconds). */
export function reportError(message: string, where = ''): void {
  const msg = String(message || 'خطأ غير معروف').slice(0, 300);
  try {
    const list = read();
    const last = list[list.length - 1];
    if (last && last.message === msg && Date.now() - last.at < 60_000) {
      last.count += 1;
      last.at = Date.now();
    } else {
      list.push({ at: Date.now(), message: msg, where: where.slice(0, 80), count: 1 });
    }
    localStorage.setItem(KEY, JSON.stringify(list.slice(-50)));
  } catch {
    /* storage unavailable */
  }
  const now = Date.now();
  if (now - lastToast > 5000) {
    lastToast = now;
    try {
      window.dispatchEvent(new CustomEvent<string>('app:error', { detail: msg.slice(0, 80) }));
    } catch {
      /* ignore */
    }
  }
}

/** Listen for script errors and unhandled promise rejections across the whole site. */
export function installGlobalErrorCapture(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('error', (e) => {
    const file = e.filename ? String(e.filename).split('/').pop() : '';
    reportError(e.message || 'خطأ غير معروف', file);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason as { message?: string } | string | null;
    reportError(typeof r === 'string' ? r : String(r?.message ?? 'خطأ غير معروف'), 'promise');
  });
}
