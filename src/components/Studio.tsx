import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Download, Film, Map as MapIcon, Music, Pause, Play, Save, Scissors, Share2, UserRound, Users, Volume2, VolumeX, Wand2, X, type LucideIcon } from 'lucide-react';
import { useApp } from '../store';
import { videoSize } from '../lib/generate';
import { hashString } from '../lib/scene/util';
import { canShareFiles, downloadBlob, shareBlob, slug } from '../lib/helpers';
import { logActivity } from '../lib/protect';
import { DAILY_LIMIT, MAX_FREE_SECONDS, isOwnerSession, recordExport, usedToday } from '../lib/quota';
import { CAP_LANGS, DEFAULT_SETTINGS, durationLabel, type CapLang, type FilmProject, type FilmSettings, type MusicMood } from '../film/types';
import { filmTitle, makeFilm, relang } from '../film/script';
import { FilmRenderer } from '../film/render';
import { estimateSize, exportFilm, supportsWebCodecs } from '../film/export';
import { LOOP_SECONDS, renderMusic } from '../film/audio';
import { speak, stopSpeaking } from '../film/voice';
import { AccountsPanel, CastPanel, EditPanel, IdeaPanel, SavePanel, ScenesPanel, SoundPanel, TypePanel, type ExportItem, type ExportResultItem, type ToolId } from './StudioPanels';

const TOOLS: { id: ToolId; name: string; icon: LucideIcon }[] = [
  { id: 'idea', name: 'الفكرة', icon: Wand2 },
  { id: 'type', name: 'نوع الفيديو', icon: Film },
  { id: 'cast', name: 'الشخصيات', icon: Users },
  { id: 'scenes', name: 'المشاهد', icon: MapIcon },
  { id: 'sound', name: 'الصوت والترجمة', icon: Music },
  { id: 'edit', name: 'المونتاج', icon: Scissors },
  { id: 'accounts', name: 'الحسابات', icon: UserRound },
  { id: 'save', name: 'الحفظ والنشر', icon: Save },
];

const PREVIEW_W: Record<FilmSettings['ratio'], number> = { '9:16': 360, '4:5': 400, '1:1': 480, '4:3': 560, '16:9': 640 };
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

interface Job {
  label: string;
  frac: number;
  eta: number | null;
  index: number;
  total: number;
}

/** The film studio: idea → script → shots → preview → export, all on the device. */
export function Studio() {
  const { studio, closeStudio, vip, name, quality, ratio, toast, addCreation, user } = useApp();
  const [s, setS] = useState<FilmSettings>(() => ({ ...DEFAULT_SETTINGS, idea: studio.idea, quality, ratio, watermark: name === 'زائر' ? '' : name }));
  const [project, setProjectState] = useState<FilmProject>(() => makeFilm({ ...DEFAULT_SETTINGS, idea: studio.idea, quality, ratio }, hashString(studio.idea) + 1, 1));
  const [tool, setTool] = useState<ToolId>('idea');
  const [episode, setEpisode] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [job, setJob] = useState<Job | null>(null);
  const [results, setResults] = useState<ExportResultItem[]>([]);
  const [owner] = useState(() => isOwnerSession());
  const [used, setUsed] = useState(() => usedToday(user?.email ?? ''));
  const exhausted = !owner && used >= DAILY_LIMIT;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rangeRef = useRef<HTMLInputElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const timeRef = useRef(0);
  const lastShot = useRef(-1);
  const abortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<{ ctx: AudioContext; src: AudioBufferSourceNode; gain: GainNode } | null>(null);
  const musicCache = useRef(new Map<MusicMood, Promise<AudioBuffer | null>>());

  const renderer = useMemo(() => new FilmRenderer(project), [project]);
  const [pw, ph] = videoSize(s.ratio, '720p');
  const previewH = Math.round((PREVIEW_W[s.ratio] * ph) / pw);

  const draw = useCallback(
    (t: number) => {
      const c = canvasRef.current;
      const ctx = c?.getContext('2d');
      if (!c || !ctx) return;
      try {
        renderer.draw(ctx, t, { siteWatermark: !vip });
      } catch {
        /* a shot that fails to draw must never break the preview */
      }
      if (rangeRef.current) rangeRef.current.value = String(t);
      if (labelRef.current) labelRef.current.textContent = `${clock(t)} / ${clock(project.duration)}`;
    },
    [renderer, vip, project.duration],
  );

  useEffect(() => {
    if (!playing) draw(timeRef.current);
  }, [draw, playing]);

  useEffect(() => () => stopSpeaking(), []);
  // closing the studio stops a running export instead of leaving it to run unseen
  useEffect(() => () => abortRef.current?.abort(), []);

  // opened from the home page button: make the whole film straight away
  useEffect(() => {
    if (studio.auto && studio.idea.trim()) void makeAndExport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const music = (mood: MusicMood) => {
    let p = musicCache.current.get(mood);
    if (!p) {
      p = renderMusic(mood, LOOP_SECONDS);
      musicCache.current.set(mood, p);
    }
    return p;
  };

  const stopMusic = () => {
    audioRef.current?.src.stop();
    audioRef.current?.ctx.close().catch(() => {});
    audioRef.current = null;
  };

  const startMusic = async () => {
    stopMusic();
    if (s.music === 'none' || muted) return;
    const buf = await music(s.music);
    if (!buf) return;
    try {
      const ctx = new AudioContext();
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0.7;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0, timeRef.current % LOOP_SECONDS);
      audioRef.current = { ctx, src, gain };
    } catch {
      audioRef.current = null;
    }
  };

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      timeRef.current += dt;
      if (timeRef.current >= project.duration) {
        timeRef.current = 0;
        draw(0);
        setPlaying(false);
        stopMusic();
        stopSpeaking();
        return;
      }
      draw(timeRef.current);
      const { index, shot } = renderer.at(timeRef.current);
      if (index !== lastShot.current) {
        lastShot.current = index;
        if (s.voice !== 'none') speak(shot.text, s.voice, s.capLang);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    void startMusic();
    return () => {
      cancelAnimationFrame(raf);
      stopMusic();
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, project, draw]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.gain.gain.value = muted ? 0 : 0.7;
  }, [muted]);

  const seek = (t: number) => {
    timeRef.current = t;
    lastShot.current = -1;
    draw(t);
    if (audioRef.current) {
      audioRef.current.src.stop();
      audioRef.current.src.start(0, t % LOOP_SECONDS);
    }
  };

  const apply = (patch: Partial<FilmSettings>, regen = false) => {
    const next: FilmSettings = { ...s, ...patch };
    setS(next);
    if (regen) regenerate(next, episode);
    else if (patch.capLang) setProjectState((p) => relang(p, next));
    else setProjectState((p) => ({ ...p, settings: next }));
  };

  const regenerate = (settings: FilmSettings, ep: number) => {
    const p = makeFilm(settings, hashString(settings.idea) + ep * 101, ep);
    setProjectState(p);
    timeRef.current = 0;
    setPlaying(false);
    return p;
  };

  const makeAndExport = async () => {
    if (!s.idea.trim()) {
      toast('اكتب فكرة الفيلم الأول', 'error');
      setTool('idea');
      return;
    }
    const p = regenerate(s, episode);
    logActivity('film', filmTitle(s));
    await runExports([{ label: s.type === 'series' ? `الحلقة ${episode}` : 'الفيلم', project: p }]);
  };

  const exportOne = async (label: string, p: FilmProject, signal: AbortSignal) => {
    const [w, h] = videoSize(p.settings.ratio, p.settings.quality);
    const long = p.duration > 180;
    const bitrate = { '480p': long ? 1.2e6 : 2e6, '720p': long ? 2.4e6 : 4e6, '1080p': long ? 4e6 : 8e6, '2160p': 4e6 }[p.settings.quality];
    const track = p.settings.music === 'none' ? null : await music(p.settings.music);
    const r = new FilmRenderer(p);
    const res = await exportFilm(p, r, {
      width: w,
      height: h,
      bitrate,
      music: track,
      frame: { siteWatermark: !vip },
      signal,
      onProgress: (frac, eta) => setJob((j) => (j ? { ...j, frac, eta } : j)),
    });
    const pc = document.createElement('canvas');
    pc.width = w;
    pc.height = h;
    const pctx = pc.getContext('2d');
    let poster = '';
    if (pctx) {
      try {
        // poster = first real scene, not the title card
        let start = 0;
        const first = p.shots.find((x) => x.kind === 'scene' && x.enabled);
        for (const x of p.shots) {
          if (x === first) break;
          if (x.enabled) start += x.duration;
        }
        r.draw(pctx, first ? start + Math.min(1.5, first.duration / 2) : Math.min(1.5, p.duration / 2), { siteWatermark: !vip });
        poster = pc.toDataURL('image/jpeg', 0.7);
      } catch {
        poster = '';
      }
    }
    const file = `ai-arena-${slug(filmTitle(p.settings))}-${label.replace(/\s+/g, '-')}.${res.ext}`;
    const item: ExportResultItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      blob: res.blob,
      url: URL.createObjectURL(res.blob),
      poster,
      ext: res.ext,
      download: () => downloadBlob(res.blob, file),
      share: async () => {
        if (canShareFiles(res.blob, file)) await shareBlob(res.blob, file, filmTitle(p.settings));
        else toast('المشاركة غير متاحة على هذا المتصفح — استخدم التنزيل', 'error');
      },
    };
    // very large files are not kept in the browser's storage: that can freeze or crash the tab
    if (res.blob.size <= 60e6) addCreation({ id: item.id, owner: user?.email, kind: 'video', prompt: `${filmTitle(p.settings)} — ${label}`, style: 'cinematic', ratio: p.settings.ratio, duration: p.duration, seed: p.seed, createdAt: Date.now(), mimeType: res.mime, ext: res.ext, blob: res.blob, poster, width: w, height: h, tags: [p.settings.type, p.settings.capLang], recorded: true });
    else toast('الملف كبير فلا يُحفظ في أعمالي — نزّله الآن', 'info');
    logActivity('export', `${label} · ${durationLabel(p.duration)} · ${estimateSize(p.duration, bitrate)}`);
    setResults((list) => [item, ...list]);
    toast(`جاهز: ${label}`, 'ok');
  };

  const runExports = async (items: ExportItem[]) => {
    if (job) return;
    const email = user?.email ?? '';
    if (!owner && items.some((it) => it.project.duration > MAX_FREE_SECONDS + 0.5)) {
      toast(`الفيديو المجاني لغاية ${MAX_FREE_SECONDS} ثانية بس`, 'info');
      return;
    }
    if (!owner && usedToday(email) >= DAILY_LIMIT) {
      setUsed(DAILY_LIMIT);
      toast(`خلصت ${DAILY_LIMIT} فيديو النهارده — كمل بكرة`, 'info');
      return;
    }
    const ac = new AbortController();
    abortRef.current = ac;
    setPlaying(false);
    stopMusic();
    for (let i = 0; i < items.length; i++) {
      if (!owner && usedToday(email) >= DAILY_LIMIT) {
        toast(`خلصت ${DAILY_LIMIT} فيديو النهارده — كمل بكرة`, 'info');
        break;
      }
      setJob({ label: items[i].label, frac: 0, eta: null, index: i, total: items.length });
      try {
        await exportOne(items[i].label, items[i].project, ac.signal);
        if (!owner) {
          recordExport(email, items[i].project.duration);
          setUsed(usedToday(email));
        }
      } catch (e) {
        const aborted = e instanceof DOMException && e.name === 'AbortError';
        toast(aborted ? 'تم إلغاء التصدير' : 'تعذر التصدير — جرّب جودة أقل أو مدة أقصر', aborted ? 'info' : 'error');
        if (!aborted) console.error(e);
        break;
      }
    }
    setJob(null);
    abortRef.current = null;
    setTool('save');
  };

  const exportLangs = (langs: CapLang[]) => {
    const items = langs.map((l) => {
      const ls = CAP_LANGS.find((x) => x.id === l);
      return { label: `ترجمة ${ls?.name ?? l}`, project: relang(project, { ...s, capLang: l }) };
    });
    void runExports(items);
    setTool('save');
  };

  const exportEpisode = (n: number) => {
    setEpisode(n);
    void runExports([{ label: `الحلقة ${n}`, project: regenerate(s, n) }]);
  };
  const exportAllEpisodes = () => {
    void runExports(Array.from({ length: s.episodes }, (_, i) => (i + 1)).map((n) => ({ label: `الحلقة ${n}`, project: makeFilm(s, hashString(s.idea) + n * 101, n) })));
  };
  const setProject = (fn: (p: FilmProject) => FilmProject) => setProjectState(fn);
  const panel = { s, apply, project, setProject };
  const busy = !!job;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-ink" role="dialog" aria-modal="true" aria-label="استوديو الأفلام">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/8 px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Clapperboard className="h-5 w-5 shrink-0 text-purple-300" />
          <h1 className="truncate text-base font-extrabold">استوديو الأفلام</h1>
          <span className="hidden text-xs text-muted sm:inline">
            {durationLabel(project.duration)} · {project.shots.filter((x) => x.enabled).length} مشهد{s.type === 'series' ? ` · الحلقة ${episode}` : ''} ·{' '}
            <span className={owner ? 'text-emerald-300' : exhausted ? 'text-rose-300' : 'text-purple-200'}>{owner ? 'المالك: استخدام مفتوح' : exhausted ? `خلصت ${DAILY_LIMIT} فيديو النهارده` : `النهارده: ${used}/${DAILY_LIMIT} فيديو`}</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => void makeAndExport()} disabled={busy} className="bg-brand shadow-brand hidden items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold text-white disabled:opacity-60 sm:flex">
            <Wand2 className="h-4 w-4" />
            اعمل الفيلم كله مرة واحدة
          </button>
          <button type="button" onClick={closeStudio} aria-label="إغلاق الاستوديو" className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-2 text-muted transition hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <nav className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-white/8 p-2 lg:w-28 lg:flex-col lg:overflow-visible lg:border-b-0 lg:border-s" aria-label="أدوات الاستوديو">
          {TOOLS.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} type="button" aria-current={tool === t.id ? 'page' : undefined} onClick={() => setTool(t.id)} className={`flex shrink-0 flex-col items-center gap-1 rounded-2xl px-3 py-2 text-[11px] font-bold transition lg:w-full ${tool === t.id ? 'bg-brand/15 text-white' : 'text-muted hover:text-white'}`}>
                <Icon className="h-5 w-5" />
                {t.name}
              </button>
            );
          })}
        </nav>

        <section className="flex shrink-0 flex-col items-center justify-center gap-3 bg-black/40 p-3 lg:w-[46%] lg:p-4">
          <div className="relative w-full" style={{ maxWidth: PREVIEW_W[s.ratio] }}>
            <canvas ref={canvasRef} width={pw} height={previewH} className="block max-h-[42dvh] w-full rounded-2xl bg-black lg:max-h-[calc(100dvh-12rem)]" style={{ aspectRatio: `${pw} / ${previewH}` }} />
            {job && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-black/75 p-4 text-center backdrop-blur-sm">
                <p className="text-sm font-extrabold">جاري تصدير {job.label}</p>
                <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-surface-3">
                  <div className="bg-brand h-full rounded-full transition-[width]" style={{ width: `${Math.round(job.frac * 100)}%` }} />
                </div>
                <p className="text-xs text-muted">
                  {Math.round(job.frac * 100)}%{job.eta !== null ? ` · متبقي ≈ ${clock(job.eta)}` : ''} · {job.index + 1}/{job.total}
                </p>
                <button type="button" onClick={() => abortRef.current?.abort()} className="rounded-full border border-white/15 px-4 py-1.5 text-xs font-bold text-zinc-200">
                  إلغاء
                </button>
              </div>
            )}
          </div>
          <div className="flex w-full items-center gap-2" style={{ maxWidth: PREVIEW_W[s.ratio] }}>
            <button type="button" onClick={() => setPlaying((v) => !v)} disabled={busy} aria-label={playing ? 'إيقاف' : 'تشغيل'} className="bg-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-60">
              {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
            <button type="button" onClick={() => setMuted((v) => !v)} aria-label={muted ? 'تشغيل الصوت' : 'كتم'} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted hover:text-white">
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input ref={rangeRef} type="range" min={0} max={project.duration} step={0.05} defaultValue={0} onChange={(e) => seek(Number(e.target.value))} className="min-w-0 flex-1 accent-purple-500" aria-label="الخط الزمني" />
            <span ref={labelRef} className="shrink-0 text-xs tabular-nums text-muted" dir="ltr">
              0:00 / {clock(project.duration)}
            </span>
          </div>
          {s.type === 'series' && (
            <div className="flex flex-wrap items-center gap-1.5" style={{ maxWidth: PREVIEW_W[s.ratio] }}>
              <span className="text-xs text-muted">الحلقة:</span>
              {Array.from({ length: s.episodes }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setEpisode(n);
                    regenerate(s, n);
                  }}
                  className={`h-7 w-7 rounded-lg text-[11px] font-bold ${episode === n ? 'bg-white text-black' : 'bg-surface-2 text-muted hover:text-white'}`}
                >
                  {n}
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {tool === 'idea' && <IdeaPanel {...panel} onMake={() => void makeAndExport()} />}
          {tool === 'type' && <TypePanel {...panel} owner={owner} />}
          {tool === 'cast' && <CastPanel {...panel} />}
          {tool === 'scenes' && <ScenesPanel {...panel} />}
          {tool === 'sound' && <SoundPanel {...panel} onExportLangs={exportLangs} />}
          {tool === 'edit' && <EditPanel {...panel} />}
          {tool === 'accounts' && <AccountsPanel {...panel} />}
          {tool === 'save' && (
            <SavePanel
              {...panel}
              busy={busy}
              results={results}
              onExport={(items) => void runExports(items.map((it) => ({ ...it, project: it.project === project ? project : it.project })))}
              onExportEpisode={exportEpisode}
              onExportAllEpisodes={exportAllEpisodes}
              owner={owner}
              used={used}
              exhausted={exhausted}
            />
          )}
          <p className="mt-6 flex items-center gap-1.5 text-[11px] text-faint">
            <Download className="h-3 w-3" />
            محرك التصدير: {supportsWebCodecs() ? 'سريع (WebCodecs)' : 'تسجيل فوري (أبطأ)'} · <Share2 className="h-3 w-3" /> الصورة السريعة متاحة من الصفحة الرئيسية
          </p>
        </section>
      </div>
    </div>
  );
}
