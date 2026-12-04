import { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, Mail, UserPlus } from 'lucide-react';
import { useApp } from '../store';
import { Toasts } from './Toasts';
import { BrandLogo, SITE_NAME, SITE_NAME_EN } from './BrandLogo';
import { LanguageButton } from './LanguageMenu';

/** The first page every visitor sees: nothing else is reachable until they sign in. */
export function AuthScreen() {
  const { login, register } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (mode: 'login' | 'register') => {
    if (busy) return;
    setError('');
    setBusy(true);
    const message = await (mode === 'login' ? login(email, password) : register(email, password));
    setBusy(false);
    if (message) setError(message);
  };

  const field =
    'w-full rounded-2xl border border-white/10 bg-ink-2 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-faint focus:border-brand/60';

  return (
    <div className="flex min-h-dvh flex-col bg-ink text-zinc-50">
      <header className="mx-auto flex h-20 w-full max-w-6xl items-center justify-between px-4 sm:h-24 sm:px-6">
        <BrandLogo className="h-16 w-16 shrink-0 drop-shadow-[0_4px_12px_rgba(16,185,129,0.35)] sm:h-20 sm:w-20" />
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-surface px-3 py-1 text-[11px] font-bold text-muted sm:flex">
            <Lock className="h-3 w-3 text-purple-300" />
            <span>تسجيل الدخول مطلوب</span>
          </span>
          <LanguageButton />
        </div>
      </header>

      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 pb-10 pt-4">
        <div aria-hidden className="animate-drift pointer-events-none absolute -top-28 left-1/2 h-72 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-emerald-500/20 blur-3xl" />

        <BrandLogo className="relative h-44 w-44 drop-shadow-[0_12px_30px_rgba(16,185,129,0.4)] sm:h-56 sm:w-56" />
        <h1 className="relative mt-5 text-center text-[26px] font-black leading-[1.25] tracking-tight sm:text-4xl">
          <span dir="rtl">{SITE_NAME}</span>
          <span dir="ltr" className="text-brand block text-lg sm:text-2xl">
            – {SITE_NAME_EN}
          </span>
        </h1>
        <p className="relative mt-3 max-w-md text-center text-sm leading-relaxed text-muted sm:text-base">حوّل أي فكرة في دماغك لفيديو وصورة في ثواني بالذكاء الاصطناعي</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit('login');
          }}
          className="relative mt-7 w-full max-w-sm rounded-3xl border border-white/10 bg-surface/90 p-4 shadow-2xl sm:p-5"
          aria-label="تسجيل الدخول"
        >
          <h2 className="text-base font-extrabold">تسجيل الدخول</h2>
          <p className="mt-0.5 text-xs text-muted">أدخل بريدك الإلكتروني وكلمة السر للمتابعة</p>

          <label className="mt-4 block">
            <span className="mb-1.5 block text-xs font-bold text-muted">البريد الإلكتروني</span>
            <span className="relative block">
              <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                type="email"
                dir="ltr"
                inputMode="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="you@example.com"
                aria-invalid={!!error}
                className={`${field} ps-10`}
              />
            </span>
          </label>

          <label className="mt-3 block">
            <span className="mb-1.5 block text-xs font-bold text-muted">كلمة السر</span>
            <span className="relative block">
              <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                type={show ? 'text' : 'password'}
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="••••••••"
                aria-invalid={!!error}
                className={`${field} px-10`}
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                className="absolute end-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-faint transition hover:text-white"
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
          </label>

          {error && (
            <p role="alert" className="mt-2.5 text-xs font-semibold text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="bg-brand shadow-brand btn-sheen mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            <span>{busy ? 'جاري التحقق…' : 'تسجيل الدخول'}</span>
          </button>

          <div className="my-3 flex items-center gap-3 text-[11px] text-faint">
            <span className="h-px flex-1 bg-white/8" />
            <span>ليس لديك حساب؟</span>
            <span className="h-px flex-1 bg-white/8" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void submit('register')}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/12 bg-surface-2 py-3 text-sm font-bold text-zinc-200 transition hover:border-brand/50 hover:text-white disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            <span>إنشاء حساب جديد</span>
          </button>

          <p className="mt-3 text-center text-[11px] leading-relaxed text-faint">تسجيل دخول تجريبي: الحسابات تُحفظ على هذا الجهاز فقط، ولا تُرسل إلى أي خادم.</p>
        </form>
      </main>
      <Toasts />
    </div>
  );
}
