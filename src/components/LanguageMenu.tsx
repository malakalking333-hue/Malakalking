import { useEffect, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { useI18n } from '../i18n';
import { LANGS, type LangCode } from '../i18n/dicts';

/** The language button visitors use to switch the interface. */
export function LanguageButton() {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="تغيير اللغة"
        className="flex items-center gap-1.5 rounded-full border border-white/10 bg-surface px-3 py-1.5 text-xs font-extrabold text-zinc-100 transition hover:border-white/25 active:scale-95"
      >
        <Globe className="h-4 w-4 text-emerald-300" />
        <span dir="ltr">{lang.toUpperCase()}</span>
      </button>

      {open && (
        <div className="animate-fade fixed inset-0 z-50 bg-black/65 backdrop-blur-sm" onClick={() => setOpen(false)} role="dialog" aria-modal="true" aria-label="اختر اللغة">
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet absolute inset-x-0 bottom-0 rounded-t-3xl border border-white/10 bg-ink-2 p-4 pb-6 sm:animate-pop sm:inset-x-auto sm:bottom-auto sm:end-4 sm:top-16 sm:w-72 sm:rounded-3xl sm:p-5"
          >
            <h2 className="text-base font-extrabold">اختر اللغة</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {LANGS.map((l) => {
                const active = l.code === lang;
                return (
                  <button
                    key={l.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setLang(l.code as LangCode);
                      setOpen(false);
                    }}
                    className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-sm font-bold transition ${
                      active ? 'border-brand bg-brand/12 text-white' : 'border-white/8 bg-surface text-muted hover:text-white'
                    }`}
                  >
                    <span dir="ltr" className="text-[11px] font-extrabold text-faint">
                      {l.code.toUpperCase()}
                    </span>
                    <span className="flex-1 text-start">{l.name}</span>
                    {active && <Check className="h-4 w-4 text-purple-300" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
