import { useMemo, useState } from 'react';
import { Image as ImageIcon, Sparkles } from 'lucide-react';
import { useApp } from '../store';
import { useI18n } from '../i18n';
import { parsePrompt } from '../lib/scene/prompt';

const SUGGESTIONS = [
  'قطة على سطح بيت وقت الغروب',
  'مدينة مستقبلية بالليل والمطر',
  'صحراء وأهرامات وقت الشروق مع جمل',
  'غابة ضبابية مع أشعة الشمس',
  'بحر هادي وقمر كبير وقارب',
  'حقل زهور في النهار',
  'فضاء وكوكب زحل وصاروخ',
];

/**
 * The first tool on the home page: the idea box and the one button that makes the whole film.
 * `hideSuggestions` drops the generic suggestions (a section shows its own).
 */
export function PromptComposer({ hideSuggestions = false }: { hideSuggestions?: boolean }) {
  const { prompt, setPrompt, style, kind, setKind, openStudio, startGen, composerRef, quality } = useApp();
  const { lang } = useI18n();
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const tags = useMemo(() => (prompt.trim() ? parsePrompt(prompt, style, 0).tags : []), [prompt, style]);

  const fail = (msg: string) => {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 450);
    composerRef.current?.focus();
  };

  const makeFilm = () => {
    if (!prompt.trim()) return fail('اكتب فكرة الفيلم الأول!');
    setError('');
    openStudio(prompt.trim(), style, true);
  };

  const makeImage = () => {
    if (!prompt.trim()) return fail('اكتب وصف الصورة الأول!');
    setError('');
    setKind('image');
    startGen({ prompt: prompt.trim(), style, kind: 'image', ratio: '9:16', duration: 4, quality });
  };

  return (
    <section className="mx-auto w-full max-w-3xl px-4 sm:px-6">
      <div className={`rounded-3xl border bg-surface/90 p-3 transition sm:p-4 ${shake ? 'animate-shake' : ''} ${error ? 'border-rose-500/60' : 'border-white/10 focus-within:border-brand/60'}`}>
        <textarea
          ref={composerRef}
          dir="auto"
          rows={3}
          maxLength={300}
          value={prompt}
          onChange={(e) => {
            setPrompt(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') makeFilm();
          }}
          placeholder="اكتب فكرتك هنا..."
          aria-label="فكرة الفيلم"
          aria-invalid={!!error}
          className="w-full resize-none bg-transparent text-base leading-relaxed text-white outline-none placeholder:text-faint sm:text-lg"
        />
        {tags.length > 0 && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <span>فهمنا من وصفك:</span>
            {tags.map((t) => (
              <span key={t} className="rounded-full border border-brand/25 bg-brand/12 px-2 py-0.5 text-purple-200">
                {t}
              </span>
            ))}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-1 text-xs font-semibold text-rose-400">
            {error}
          </p>
        )}
        <button type="button" onClick={makeFilm} className="bg-brand shadow-brand btn-sheen mt-3 flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-extrabold text-white transition hover:brightness-110 active:scale-[0.99] sm:text-lg">
          <Sparkles className="h-5 w-5" />
          <span>اعمل الفيلم كله مرة واحدة</span>
        </button>
        <div className="mt-2 flex items-center justify-between gap-2">
          <button type="button" onClick={makeImage} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-muted transition hover:text-white">
            <ImageIcon className="h-4 w-4" />
            <span>إنشاء صورة من الفكرة</span>
          </button>
          {kind === 'image' && <span className="text-[11px] text-faint">9:16 · {quality}</span>}
        </div>
        {lang !== 'ar' && <p className="mt-1 text-[11px] text-faint">الأمثلة الجاهزة تُدرج بالعربية، والمولّد يفهم العربية والإنجليزية.</p>}
      </div>
      {!hideSuggestions && (
        <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto">
          <span className="shrink-0 text-xs text-faint">جرّب:</span>
          {SUGGESTIONS.map((sug) => (
            <button
              key={sug}
              type="button"
              onClick={() => {
                setPrompt(sug);
                setError('');
                composerRef.current?.focus();
              }}
              className="shrink-0 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-muted transition hover:border-white/20 hover:text-white"
            >
              {sug}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
