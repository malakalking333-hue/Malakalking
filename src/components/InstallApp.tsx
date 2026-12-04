import { useEffect, useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { useApp } from '../store';
import { downloadBlob } from '../lib/helpers';
import { reportError } from '../lib/errors';

interface PromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

/** A copy can be downloaded only when the site is served from a host (not opened as a local file). */
const ONLINE = typeof location !== 'undefined' && /^https?:$/.test(location.protocol);

/** "Use it as an app": the browser's install prompt when offered, the exact steps otherwise, plus a file copy. */
export function InstallApp() {
  const { toast } = useApp();
  const [evt, setEvt] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as PromptEvent);
    };
    const onDone = () => {
      setInstalled(true);
      setEvt(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onDone);
    if (window.matchMedia('(display-mode: standalone)').matches) setInstalled(true);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onDone);
    };
  }, []);

  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);

  const install = async () => {
    if (!evt) return;
    await evt.prompt();
    const choice = await evt.userChoice;
    if (choice.outcome === 'accepted') toast('تم تثبيت التطبيق', 'ok');
    setEvt(null);
  };

  const copy = async () => {
    try {
      const res = await fetch(location.href, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = new Blob([await res.arrayBuffer()], { type: 'text/html' });
      downloadBlob(blob, 'malakalking-site.html');
      toast('تم تنزيل نسخة من الموقع', 'ok');
    } catch (e) {
      reportError(e instanceof Error ? e.message : 'site copy failed', 'copy');
      toast('تعذر تنزيل النسخة الآن', 'error');
    }
  };

  return (
    <div className="rounded-3xl border border-white/8 bg-surface p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300">
          <Smartphone className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{installed ? 'التطبيق مثبّت على هذا الجهاز' : 'نزّل الموقع كتطبيق'}</p>
          <p className="text-xs leading-relaxed text-muted">يفتح من الشاشة الرئيسية بشاشة كاملة، ويشتغل بدون إنترنت ما عدا المعرض.</p>
        </div>
      </div>

      {installed ? null : evt ? (
        <button type="button" onClick={() => void install()} className="bg-brand shadow-brand mt-3 w-full rounded-2xl py-3 text-sm font-extrabold text-white">
          ثبّت التطبيق
        </button>
      ) : (
        <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-xs leading-relaxed text-zinc-200">
          {ios
            ? 'على iPhone: افتح الموقع في Safari، اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».'
            : 'على Vivo وكل أجهزة Android: افتح الموقع في تطبيق Chrome (مش متصفح Vivo)، اضغط القائمة ⋮ فوق، ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». لو فتحته من متصفح Vivo: القائمة ثم «إضافة إلى سطح المكتب».'}
          <br />
          الخيار يظهر بعد رفع الموقع على استضافة بـ HTTPS.
        </p>
      )}

      <div className="mt-3 border-t border-white/8 pt-3">
        <p className="text-xs font-bold">نسخة من الموقع على جهازك</p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">ملف واحد يفتح في أي متصفح ويعمل بدون إنترنت (ما عدا المعرض). ينفع تحفظه احتياطيًا أو تبعته لموبايلك.</p>
        {ONLINE ? (
          <button type="button" onClick={() => void copy()} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-surface-2 py-2.5 text-xs font-bold text-zinc-200 transition hover:border-brand/50 hover:text-white">
            <Download className="h-4 w-4" />
            نزّل نسخة من الموقع
          </button>
        ) : (
          <p className="mt-2 text-[11px] text-faint">زر التنزيل يظهر بعد رفع الموقع على استضافة.</p>
        )}
      </div>
    </div>
  );
}
