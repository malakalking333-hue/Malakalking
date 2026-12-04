import { QUALITY_LABEL } from '../lib/helpers';
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, Download, Loader2, Pencil, RefreshCw, Share2, Sparkles, X } from 'lucide-react';
import { useApp } from '../store';
import { generate, STAGES, videoSize, type Generated } from '../lib/generate';
import { canShareFiles, copyText, downloadBlob, RATIO_LABEL, shareBlob, slug, STYLE_LABEL, uid } from '../lib/helpers';
import type { Creation } from '../types';

export function GenerationSheet() {
  const { gen, closeGen, addCreation, vip, toast, setPrompt, focusComposer, user } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [state, setState] = useState<'generating' | 'done' | 'error'>('generating');
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState<Generated | null>(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!gen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ac = new AbortController();
    let objectUrl = '';
    setState('generating');
    setProgress(0);
    setStage(0);
    setResult(null);
    setUrl('');
    setError('');

    generate({
      ...gen,
      watermark: !vip,
      canvas,
      signal: ac.signal,
      onProgress: (p, s) => {
        setProgress(p);
        setStage(s);
      },
    })
      .then((g) => {
        if (ac.signal.aborted) return;
        objectUrl = URL.createObjectURL(g.blob);
        setUrl(objectUrl);
        setResult(g);
        setState('done');
        if (g.recorded) {
          const creation: Creation = {
            id: uid(),
            owner: user?.email,
            kind: gen.kind,
            prompt: gen.prompt,
            style: gen.style,
            ratio: gen.ratio,
            duration: g.duration,
            seed: g.seed,
            createdAt: Date.now(),
            mimeType: g.mimeType,
            ext: g.ext,
            blob: g.blob,
            poster: g.poster,
            width: g.width,
            height: g.height,
            tags: g.cfg.tags,
            recorded: g.recorded,
          };
          addCreation(creation);
        }
      })
      .catch((err: unknown) => {
        if (ac.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
        setState('error');
      });

    return () => {
      ac.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // `vip` and `user` are read once per run on purpose: changing them mid-generation must not restart the job.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gen, run]);

  useEffect(() => {
    if (!gen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeGen();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gen, closeGen]);

  if (!gen) return null;

  const [vw, vh] = videoSize(gen.ratio, gen.quality);
  const isVideo = gen.kind === 'video';
  const showVideo = state === 'done' && !!result?.recorded && isVideo;
  const showImage = state === 'done' && !!result && (!isVideo || !result.recorded);
  const file = result ? `ai-arena-${slug(gen.prompt)}.${result.ext}` : '';
  const pct = Math.round(progress * 100);
  const title = state === 'error' ? 'تعذر التوليد' : state === 'done' ? 'جاهز' : isVideo ? 'جاري إنشاء الفيديو…' : 'جاري إنشاء الصورة…';

  const download = () => {
    if (!result) return;
    downloadBlob(result.blob, file);
    toast('بدأ التحميل', 'ok');
  };

  const share = async () => {
    if (!result) return;
    try {
      if (canShareFiles(result.blob, file)) {
        await shareBlob(result.blob, file, gen.prompt);
        return;
      }
    } catch {
      return; // share sheet cancelled
    }
    const ok = await copyText(gen.prompt);
    toast(ok ? 'تم نسخ الوصف' : 'تعذر المشاركة على هذا المتصفح', ok ? 'ok' : 'error');
  };

  const copy = async () => {
    const ok = await copyText(gen.prompt);
    toast(ok ? 'تم نسخ الوصف' : 'تعذر النسخ', ok ? 'ok' : 'error');
  };

  const edit = () => {
    setPrompt(gen.prompt);
    closeGen();
    focusComposer();
  };

  return (
    <div className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-md sm:items-center" role="dialog" aria-modal="true" aria-label="إنشاء">
      <div className="animate-sheet relative max-h-[96dvh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-ink-2 p-4 shadow-2xl sm:max-w-3xl sm:animate-pop sm:rounded-3xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 text-lg font-extrabold">
              <span>{title}</span>
              {state === 'done' && <Sparkles className="h-4 w-4 text-purple-300" />}
            </h2>
            <p className="mt-0.5 truncate text-xs text-muted">«{gen.prompt}»</p>
          </div>
          <button type="button" onClick={closeGen} aria-label="إغلاق" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted transition hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-stretch sm:gap-6">
          <div className="flex w-full items-center justify-center sm:flex-1">
            <canvas
              ref={canvasRef}
              width={vw}
              height={vh}
              className={`h-auto max-h-[44dvh] w-auto max-w-full rounded-2xl bg-black object-contain shadow-2xl sm:max-h-[62dvh] ${showVideo || showImage ? 'hidden' : ''}`}
            />
            {showVideo && (
              <video src={url} poster={result?.poster} width={vw} height={vh} autoPlay loop muted playsInline controls className="h-auto max-h-[44dvh] w-auto max-w-full rounded-2xl bg-black object-contain shadow-2xl sm:max-h-[62dvh]" />
            )}
            {showImage && <img src={url} alt={gen.prompt} className="h-auto max-h-[44dvh] w-auto max-w-full rounded-2xl object-contain shadow-2xl sm:max-h-[62dvh]" />}
          </div>

          <div className="flex w-full flex-col sm:w-64 sm:shrink-0">
            {state === 'generating' && (
              <>
                <ol className="space-y-2.5">
                  {STAGES.map((label, i) => {
                    const done = i < stage;
                    const current = i === stage;
                    return (
                      <li key={label} className={`flex items-center gap-2.5 text-sm ${done || current ? 'text-white' : 'text-faint'} ${current ? 'font-bold' : ''}`}>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full ${done ? 'bg-brand text-white' : current ? 'border border-brand text-purple-300' : 'border border-white/15'}`}>
                          {done ? <Check className="h-3.5 w-3.5" /> : current ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                        </span>
                        <span>{label}</span>
                      </li>
                    );
                  })}
                </ol>
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="التقدم">
                  <div className="bg-brand h-full rounded-full transition-[width] duration-200" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-faint">توليد تجريبي على جهازك — يعمل بدون إنترنت.</p>
                <button type="button" onClick={closeGen} className="mt-4 w-full rounded-2xl border border-white/10 bg-surface py-2.5 text-sm font-bold text-muted transition hover:text-white sm:mt-auto">
                  إلغاء
                </button>
              </>
            )}

            {state === 'done' && result && (
              <>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">{STYLE_LABEL[gen.style]}</span>
                  <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">{RATIO_LABEL[gen.ratio]}</span>
                  <span dir="ltr" className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">
                    {QUALITY_LABEL[gen.quality]}
                  </span>
                  {isVideo && result.recorded && <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">{result.duration} ث</span>}
                  <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted" dir="ltr">
                    {result.width}×{result.height}
                  </span>
                </div>
                {!result.recorded && (
                  <p className="mt-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs leading-relaxed text-amber-200">
                    متصفحك لا يدعم تسجيل الفيديو — حفظنا لك صورة ثابتة للمشهد.
                  </p>
                )}
                <button type="button" onClick={download} className="bg-brand shadow-brand mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold text-white transition hover:brightness-110">
                  <Download className="h-4 w-4" />
                  <span>{isVideo && result.recorded ? 'تحميل الفيديو' : 'تحميل الصورة'}</span>
                </button>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" onClick={share} className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-surface py-2.5 text-xs font-bold text-muted transition hover:text-white">
                    <Share2 className="h-3.5 w-3.5" />
                    <span>مشاركة</span>
                  </button>
                  <button type="button" onClick={copy} className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-surface py-2.5 text-xs font-bold text-muted transition hover:text-white">
                    <Copy className="h-3.5 w-3.5" />
                    <span>نسخ الوصف</span>
                  </button>
                  <button type="button" onClick={() => setRun((r) => r + 1)} className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-surface py-2.5 text-xs font-bold text-muted transition hover:text-white">
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>إعادة التوليد</span>
                  </button>
                  <button type="button" onClick={edit} className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-surface py-2.5 text-xs font-bold text-muted transition hover:text-white">
                    <Pencil className="h-3.5 w-3.5" />
                    <span>تعديل الوصف</span>
                  </button>
                </div>
                {result.recorded && <p className="mt-3 text-[11px] leading-relaxed text-faint">تم الحفظ في «حسابي ← أعمالي».</p>}
              </>
            )}

            {state === 'error' && (
              <>
                <div className="flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
                <button type="button" onClick={() => setRun((r) => r + 1)} className="bg-brand shadow-brand mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold text-white">
                  <RefreshCw className="h-4 w-4" />
                  <span>حاول مرة أخرى</span>
                </button>
                <button type="button" onClick={edit} className="mt-2 w-full rounded-2xl border border-white/10 bg-surface py-2.5 text-sm font-bold text-muted transition hover:text-white">
                  تعديل الوصف
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
