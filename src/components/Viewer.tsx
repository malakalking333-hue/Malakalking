import { useEffect } from 'react';
import { Bookmark, Download, ExternalLink, Share2, Trash2, Wand2, X } from 'lucide-react';
import { useApp } from '../store';
import { canShareFiles, copyText, downloadBlob, formatDuration, RATIO_LABEL, shareBlob, slug, STYLE_LABEL, timeAgo } from '../lib/helpers';

type Nav = Navigator & { share?: (data: ShareData) => Promise<void> };

export function Viewer() {
  const { viewer, openViewer, saved, toggleSaved, usePrompt, toast, removeCreation } = useApp();

  useEffect(() => {
    if (!viewer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') openViewer(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewer, openViewer]);

  if (!viewer) return null;
  const mine = viewer.mine;
  const isVideo = viewer.type === 'video';
  const isSaved = saved.includes(viewer.id);
  const file = mine ? `ai-arena-${slug(mine.prompt)}.${mine.ext}` : '';

  const onShare = async () => {
    try {
      if (mine && canShareFiles(mine.blob, file)) {
        await shareBlob(mine.blob, file, viewer.title);
        return;
      }
      const nav = navigator as Nav;
      if (!mine && nav.share) {
        await nav.share({ title: viewer.title, text: viewer.prompt, url: viewer.src });
        return;
      }
      const ok = await copyText(viewer.prompt);
      toast(ok ? 'تم نسخ الوصف' : 'تعذر النسخ', ok ? 'ok' : 'error');
    } catch {
      /* the user cancelled the share sheet */
    }
  };

  const onDownload = () => {
    if (!mine) return;
    downloadBlob(mine.blob, file);
    toast('بدأ التحميل', 'ok');
  };

  return (
    <div className="animate-fade fixed inset-0 z-50 flex flex-col bg-black/95 sm:flex-row" role="dialog" aria-modal="true" aria-label={viewer.title}>
      <button
        type="button"
        onClick={() => openViewer(null)}
        aria-label="إغلاق"
        className="absolute end-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="relative flex min-h-0 flex-1 items-center justify-center sm:p-6">
        {isVideo ? (
          <video src={viewer.src} poster={viewer.posterLg ?? viewer.poster} controls autoPlay loop muted playsInline className="max-h-full max-w-full object-contain" />
        ) : (
          <img src={viewer.src} alt={viewer.title} className="max-h-full max-w-full object-contain" />
        )}
      </div>

      <aside className="w-full shrink-0 overflow-y-auto border-t border-white/8 bg-ink-2 p-4 sm:w-80 sm:border-s sm:border-t-0 sm:p-6 lg:w-96">
        <div className="flex items-start gap-2">
          <h2 className="text-lg font-extrabold leading-snug">{viewer.title}</h2>
        </div>

        <p className="mt-3 rounded-2xl border border-white/8 bg-surface p-3 text-sm leading-relaxed text-zinc-200">«{viewer.prompt}»</p>

        <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
          {mine ? (
            <>
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">{STYLE_LABEL[mine.style]}</span>
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">{RATIO_LABEL[mine.ratio]}</span>
              {mine.kind === 'video' && <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">{mine.duration} ث</span>}
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted" dir="ltr">
                {mine.width}×{mine.height}
              </span>
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">{timeAgo(mine.createdAt)}</span>
            </>
          ) : (
            <>
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">{isVideo ? 'فيديو' : 'صورة'}</span>
              {isVideo && viewer.duration ? <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted" dir="ltr">{formatDuration(viewer.duration)}</span> : null}
              {viewer.categories?.map((c) => (
                <span key={c} className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">
                  {c === 'trend' ? 'ترند' : c === 'cinematic' ? 'سينمائي' : c === 'anime' ? 'انمي' : c === 'dance' ? 'رقص' : 'كوميدي'}
                </span>
              ))}
            </>
          )}
        </div>

        <div className="mt-4 grid gap-2">
          <button
            type="button"
            onClick={() => usePrompt(viewer.prompt)}
            className="bg-brand shadow-brand flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold text-white transition hover:brightness-110"
          >
            <Wand2 className="h-4 w-4" />
            <span>جرّب نفس الوصف</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => toggleSaved(viewer.id)}
              aria-pressed={isSaved}
              className={`flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-sm font-bold transition ${isSaved ? 'border-brand/50 bg-brand/15 text-purple-200' : 'border-white/10 bg-surface text-muted hover:text-white'}`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'محفوظ' : 'حفظ'}</span>
            </button>
            <button
              type="button"
              onClick={onShare}
              className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-surface py-2.5 text-sm font-bold text-muted transition hover:text-white"
            >
              <Share2 className="h-4 w-4" />
              <span>مشاركة</span>
            </button>
            {mine ? (
              <button
                type="button"
                onClick={onDownload}
                className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-surface py-2.5 text-sm font-bold text-muted transition hover:text-white"
              >
                <Download className="h-4 w-4" />
                <span>تحميل</span>
              </button>
            ) : (
              <a
                href={viewer.src}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-surface py-2.5 text-sm font-bold text-muted transition hover:text-white"
              >
                <ExternalLink className="h-4 w-4" />
                <span>المصدر</span>
              </a>
            )}
            {mine && (
              <button
                type="button"
                onClick={() => {
                  removeCreation(mine.id);
                  toast('تم حذف العمل', 'info');
                }}
                className="flex items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-sm font-bold text-rose-300 transition hover:bg-rose-500/20"
              >
                <Trash2 className="h-4 w-4" />
                <span>حذف</span>
              </button>
            )}
          </div>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-faint">
          {mine ? (
            'تم توليد هذا العمل محليًا على جهازك وحفظه في «أعمالي».'
          ) : (
            <>
              <span>محتوى تجريبي من مكتبة Pexels</span>
              {viewer.author && (
                <span>
                  {' — بعدسة '}
                  <span dir="ltr">{viewer.author}</span>
                </span>
              )}
              <span>. اضغط «جرّب نفس الوصف» لتوليد مشهد مشابه.</span>
            </>
          )}
        </p>
      </aside>
    </div>
  );
}
