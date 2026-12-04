import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Copy, ExternalLink, Globe, Lock, RefreshCw, Volume2 } from 'lucide-react';
import { useApp } from '../store';
import { videoSize, type Quality } from '../lib/generate';
import type { Subject, TerrainId } from '../lib/scene/types';
import { copyText } from '../lib/helpers';
import { CAPTION_COLORS, CAP_LANGS, CHARACTERS, FILM_TYPES, FILTERS, GENRE_NAMES, MUSIC_MOODS, SCENE_OPTIONS, SIDEKICKS, TEMPLATES, VOICES, durationLabel, type CapLang, type CharacterKind, type FilmProject, type FilmSettings } from '../film/types';
import { placeName, rerollShot } from '../film/script';
import { FilmRenderer } from '../film/render';
import { speak } from '../film/voice';
import { logActivity } from '../lib/protect';
import { DAILY_LIMIT, MAX_FREE_SECONDS } from '../lib/quota';

export type ToolId = 'idea' | 'type' | 'cast' | 'scenes' | 'sound' | 'edit' | 'accounts' | 'save';

export interface PanelProps {
  s: FilmSettings;
  /** Patch the settings; `regen` rewrites the shot list. */
  apply: (patch: Partial<FilmSettings>, regen?: boolean) => void;
  project: FilmProject;
  setProject: (fn: (p: FilmProject) => FilmProject) => void;
}

const chip = (active: boolean) =>
  `shrink-0 rounded-xl border px-3 py-2 text-xs font-bold transition ${active ? 'border-brand bg-brand/15 text-white' : 'border-white/10 bg-surface text-muted hover:text-white'}`;
const h2 = 'mb-2 text-xs font-extrabold text-muted';
const input = 'w-full rounded-xl border border-white/10 bg-ink-2 px-3 py-2 text-sm text-white outline-none focus:border-brand/60';
const btn = 'flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-surface-2 py-2 text-xs font-bold text-zinc-200 transition hover:border-brand/50';

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className={h2}>{title}</h3>
      {children}
    </div>
  );
}

function Chips<T extends string>({ items, value, onPick }: { items: { id: T; name: string }[]; value: T; onPick: (id: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((i) => (
        <button key={i.id} type="button" aria-pressed={value === i.id} onClick={() => onPick(i.id)} className={chip(value === i.id)}>
          {i.name}
        </button>
      ))}
    </div>
  );
}

/** A still of a shot drawn with the real renderer. */
export function ShotThumb({ shot, s, w = 112, captions = false }: { shot: FilmProject['shots'][number]; s: FilmSettings; w?: number; captions?: boolean }) {
  const [src, setSrc] = useState('');
  const [vw, vh] = videoSize(s.ratio, '480p');
  const key = `${shot.id}:${shot.cfg.seed}:${shot.cfg.terrain}:${shot.cfg.time}:${shot.cfg.weather}:${s.ratio}:${s.filter}:${s.character}:${s.gender}:${captions}:${s.capLang}:${shot.text}:${shot.duration}`;
  useEffect(() => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = Math.round((w * vh) / vw);
    const r = new FilmRenderer({ id: 'thumb', seed: 0, episode: 1, settings: { ...s, captions }, shots: [shot], duration: shot.duration });
    const ctx = c.getContext('2d');
    if (!ctx) return;
    try {
      r.draw(ctx, shot.kind === 'scene' ? Math.min(1.5, shot.duration / 2) : shot.duration / 2, { siteWatermark: false });
      setSrc(c.toDataURL('image/jpeg', 0.8));
    } catch {
      setSrc('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return src ? <img src={src} alt="" className="block rounded-lg object-cover" style={{ width: w }} /> : <div className="skeleton rounded-lg" style={{ width: w, aspectRatio: `${vw} / ${vh}` }} />;
}

/* ---------------------------------------------------------------------- 1 */
export function IdeaPanel({ s, apply, onMake }: PanelProps & { onMake: () => void }) {
  const ideas = ['ولد ماشي في سوهاج وقت الغروب', 'قطة بتدور على بيتها في المدينة بالليل', 'رائد فضاء وحيد على كوكب مجهول', 'أميرة تهرب من القصر وتلاقي كلب في الغابة', 'شاب مصري بيفتح مشروع في القاهرة'];
  return (
    <div className="space-y-4">
      <Group title="فكرة الفيلم">
        <textarea dir="auto" rows={5} maxLength={300} value={s.idea} onChange={(e) => apply({ idea: e.target.value })} placeholder="اكتب فكرتك هنا..." className={`${input} resize-none leading-relaxed`} />
        <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {ideas.map((i) => (
            <button key={i} type="button" onClick={() => apply({ idea: i })} className={`${chip(false)} shrink-0`}>
              {i}
            </button>
          ))}
        </div>
      </Group>
      <button type="button" onClick={onMake} className="bg-brand shadow-brand btn-sheen flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-extrabold text-white transition hover:brightness-110">
        <span>اعمل الفيلم كله مرة واحدة</span>
      </button>
      <p className="text-[11px] leading-relaxed text-faint">يكتب السيناريو ويقسّمه مشاهد ويحرّكها ويصدر ملف فيديو — كله على جهازك.</p>
    </div>
  );
}

/* ---------------------------------------------------------------------- 2 */
export function TypePanel({ s, apply, owner }: PanelProps & { owner: boolean }) {
  const t = FILM_TYPES.find((x) => x.id === s.type) ?? FILM_TYPES[0];
  const toSec = (v: number) => (t.unit === 'min' ? v * 60 : v);
  const fromSec = (sec: number) => (t.unit === 'min' ? Math.max(1, Math.round(sec / 60)) : Math.max(1, Math.round(sec)));
  const toggleGenre = (g: string) => {
    const has = s.genres.includes(g);
    apply({ genres: has ? s.genres.filter((x) => x !== g) : [...s.genres, g] }, true);
  };
  return (
    <div className="space-y-4">
      <Group title="نوع الفيديو">
        <div className="grid grid-cols-2 gap-2">
          {FILM_TYPES.map((x) => {
            const locked = !owner && x.id !== 'short';
            return (
            <button key={x.id} type="button" disabled={locked} aria-pressed={s.type === x.id} onClick={() => apply({ type: x.id, duration: x.id === 'short' ? 20 : x.id === 'film' ? 120 : x.id === 'long' ? 600 : 600, genres: x.genres.includes(s.genres[0] ?? '') ? s.genres : [x.genres[0]], shotCount: 0 }, true)} className={`rounded-2xl border p-3 text-start transition ${s.type === x.id ? 'border-brand bg-brand/12' : 'border-white/8 bg-surface hover:border-white/20 disabled:opacity-50'}`}>
              <span className="block text-sm font-extrabold">{x.name}</span>
              <span className="mt-0.5 block text-[11px] leading-snug text-muted">{x.hint}</span>
              {locked && <span className="mt-1 inline-block rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-bold text-amber-200">للمالك فقط · المجاني فيديو 20 ثانية</span>}
            </button>
            );
          })}
        </div>
      </Group>
      <Group title={t.unit === 'min' ? `المدة: ${s.duration / 60} دقيقة` : `المدة: ${s.duration} ثانية`}>
        <input type="range" min={t.min} max={owner || t.unit === 'min' ? t.max : MAX_FREE_SECONDS} step={t.step} value={fromSec(s.duration)} onChange={(e) => apply({ duration: toSec(Number(e.target.value)), shotCount: 0 }, true)} className="w-full accent-purple-500" />
        <div className="mt-1 flex justify-between text-[11px] text-faint">
          <span>{t.unit === 'min' ? `${t.min} د` : `${t.min} ث`}</span>
          <span>{`${owner || t.unit === 'min' ? t.max : MAX_FREE_SECONDS} ${t.unit === 'min' ? 'د' : 'ث'}`}</span>
        </div>
      </Group>
      {s.type === 'series' && (
        <Group title="كام حلقة؟">
          <Chips items={[5, 10, 30].map((n) => ({ id: String(n), name: `${n} حلقة` }))} value={String(s.episodes)} onPick={(v) => apply({ episodes: Number(v) })} />
        </Group>
      )}
      <Group title="النوع">
        <div className="flex flex-wrap gap-1.5">
          {t.genres.map((g) => (
            <button key={g} type="button" aria-pressed={s.genres.includes(g)} onClick={() => toggleGenre(g)} className={chip(s.genres.includes(g))}>
              {GENRE_NAMES[g]}
            </button>
          ))}
        </div>
      </Group>
    </div>
  );
}

/* ---------------------------------------------------------------------- 3 */
const KINDS: { id: CharacterKind | 'all'; name: string }[] = [
  { id: 'all', name: 'الكل' },
  { id: 'cartoon', name: 'كرتون' },
  { id: 'avatar', name: 'أفاتار' },
  { id: 'youth', name: 'شباب' },
  { id: 'adults', name: 'كبار' },
  { id: 'kids', name: 'أطفال' },
];

export function CastPanel({ s, apply }: PanelProps) {
  const [kind, setKind] = useState<CharacterKind | 'all'>('all');
  const list = CHARACTERS.filter((c) => kind === 'all' || c.kind === kind);
  const heroShot = (subject: Subject): FilmProject['shots'][number] => ({
    id: 'cast',
    kind: 'scene',
    cfg: { seed: 11, style: 'anime', terrain: 'hills', time: 'day', weather: 'clear', subjects: [{ ...subject, look: subject.look ? { ...subject.look, gender: s.gender } : undefined }], extras: {}, tags: [] },
    duration: 2,
    transition: 'cut',
    camera: 'track',
    beat: 'hero',
    text: '',
    enabled: true,
  });
  return (
    <div className="space-y-4">
      <Group title="النوع">
        <Chips
          items={[
            { id: 'm', name: 'ذكر' },
            { id: 'f', name: 'أنثى' },
          ]}
          value={s.gender}
          onPick={(g) => apply({ gender: g }, true)}
        />
      </Group>
      <Group title="الشخصية الرئيسية">
        <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto pb-1">
          {KINDS.map((k) => (
            <button key={k.id} type="button" onClick={() => setKind(k.id)} className={chip(kind === k.id)}>
              {k.name}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {list.map((c) => (
            <button key={c.id} type="button" aria-pressed={s.character === c.id} onClick={() => apply({ character: c.id }, true)} className={`overflow-hidden rounded-xl border p-1.5 text-center transition ${s.character === c.id ? 'border-brand bg-brand/12' : 'border-white/8 bg-surface hover:border-white/20'}`}>
              <div className="flex justify-center">
                <ShotThumb shot={heroShot(c.subject)} s={{ ...s, captions: false }} w={84} />
              </div>
              <span className="mt-1 block truncate text-[11px] font-bold">{c.name}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-faint">{CHARACTERS.length} شكل جاهز، وكل شكل بشري يتحول ذكر/أنثى من الزر فوق — يعني {CHARACTERS.length * 2 - 8} شكل مختلف.</p>
      </Group>
      <Group title="صاحب أو صاحبة في الرحلة">
        <Chips items={SIDEKICKS} value={s.sidekick} onPick={(id) => apply({ sidekick: id }, true)} />
      </Group>
    </div>
  );
}

/* ---------------------------------------------------------------------- 4 */
export function ScenesPanel({ s, apply, project, setProject }: PanelProps) {
  const toggleScene = (id: TerrainId) => {
    const has = s.scenes.includes(id);
    apply({ scenes: has ? s.scenes.filter((x) => x !== id) : [...s.scenes, id] }, true);
  };
  const shots = project.shots;
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= shots.length) return;
    const next = [...shots];
    [next[i], next[j]] = [next[j], next[i]];
    setProject((p) => ({ ...p, shots: next, duration: next.filter((x) => x.enabled).reduce((a, x) => a + x.duration, 0) }));
  };
  const update = (i: number, fn: (sh: FilmProject['shots'][number]) => FilmProject['shots'][number]) =>
    setProject((p) => {
      const next = p.shots.map((sh, k) => (k === i ? fn(sh) : sh));
      return { ...p, shots: next, duration: next.filter((x) => x.enabled).reduce((a, x) => a + x.duration, 0) };
    });
  return (
    <div className="space-y-4">
      <Group title="مشاهد جاهزة">
        <div className="flex flex-wrap gap-1.5">
          {SCENE_OPTIONS.map((o) => (
            <button key={o.id} type="button" aria-pressed={s.scenes.includes(o.id)} onClick={() => toggleScene(o.id)} className={chip(s.scenes.includes(o.id))}>
              {o.name}
            </button>
          ))}
        </div>
        {!s.scenes.length && <p className="mt-1.5 text-[11px] text-faint">من غير اختيار، المشاهد بتتختف تلقائي من فكرتك ومن القالب.</p>}
      </Group>
      <Group title="قوالب جاهزة">
        <Chips items={TEMPLATES} value={s.template} onPick={(id) => apply({ template: id }, true)} />
      </Group>
      <Group title={s.shotCount ? `عدد المشاهد: ${s.shotCount}` : 'عدد المشاهد: تلقائي'}>
        <input type="range" min={0} max={50} step={1} value={s.shotCount} onChange={(e) => apply({ shotCount: Number(e.target.value) }, true)} className="w-full accent-purple-500" />
        <div className="mt-1 flex justify-between text-[11px] text-faint">
          <span>تلقائي</span>
          <span>50 مشهد</span>
        </div>
      </Group>
      <Group title={`اختر المشاهد وعدّلها (${shots.length})`}>
        <ol className="space-y-2">
          {shots.map((sh, i) => (
            <li key={sh.id} className={`flex gap-2 rounded-2xl border border-white/8 bg-surface p-2 ${sh.enabled ? '' : 'opacity-50'}`}>
              <ShotThumb shot={sh} s={s} w={72} />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="font-extrabold text-purple-200">#{i + 1}</span>
                  <span className="truncate text-muted">{sh.kind === 'scene' ? placeName(sh.cfg.terrain, 'ar-eg') : sh.kind === 'title' ? 'كارت العنوان' : 'كارت النهاية'}</span>
                  <span className="ms-auto flex gap-1">
                    <button type="button" onClick={() => move(i, -1)} aria-label="أعلى" className={`${btn} h-7 w-7 !p-0`}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} aria-label="أسفل" className={`${btn} h-7 w-7 !p-0`}>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </div>
                {sh.kind === 'scene' && <input value={sh.text} onChange={(e) => update(i, (x) => ({ ...x, text: e.target.value }))} aria-label="نص المشهد" className={`${input} !py-1 text-[11px]`} />}
                <div className="flex flex-wrap items-center gap-1.5">
                  <label className="flex items-center gap-1 text-[11px] text-muted">
                    قص
                    <input type="number" dir="ltr" min={0.5} max={120} step={0.5} value={sh.duration} onChange={(e) => update(i, (x) => ({ ...x, duration: Math.max(0.5, Number(e.target.value) || 0.5) }))} className={`${input} !w-16 !py-0.5 text-[11px]`} />
                    ث
                  </label>
                  <label className="flex items-center gap-1 text-[11px] text-muted">
                    <input type="checkbox" checked={sh.enabled} onChange={(e) => update(i, (x) => ({ ...x, enabled: e.target.checked }))} className="accent-purple-500" />
                    ضمن
                  </label>
                  <span className="ms-auto flex gap-1">
                    {sh.kind === 'scene' && (
                      <button type="button" onClick={() => update(i, (x) => rerollShot(x, s, s.scenes.length ? s.scenes : [x.cfg.terrain]))} className={`${btn} !px-2 !py-1`}>
                        <RefreshCw className="h-3.5 w-3.5" />
                        غيّر المشهد
                      </button>
                    )}
                    <button type="button" onClick={() => setProject((p) => ({ ...p, shots: [...p.shots.slice(0, i + 1), { ...sh, id: `${sh.id}c${i}` }, ...p.shots.slice(i + 1)] }))} className={`${btn} !px-2 !py-1`} aria-label="لصق نسخة">
                      <Copy className="h-3.5 w-3.5" />
                      لصق
                    </button>
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Group>
    </div>
  );
}

/* ---------------------------------------------------------------------- 5 */
export function SoundPanel({ s, apply, onExportLangs }: PanelProps & { onExportLangs: (langs: CapLang[]) => void }) {
  return (
    <div className="space-y-4">
      <Group title="لغة الكلام والترجمة">
        <Chips items={CAP_LANGS.map((l) => ({ id: l.id, name: l.name }))} value={s.capLang} onPick={(id) => apply({ capLang: id }, false)} />
      </Group>
      <Group title="نوع الصوت (تعليق أثناء المعاينة)">
        <Chips items={VOICES.map((v) => ({ id: v.id, name: v.name }))} value={s.voice} onPick={(id) => apply({ voice: id })} />
        <button type="button" onClick={() => speak('كان يا ما كان… في يوم من الأيام', s.voice === 'none' ? 'man' : s.voice, s.capLang)} className={`${btn} mt-2 w-full`}>
          <Volume2 className="h-4 w-4" />
          جرّب الصوت
        </button>
        <p className="mt-1.5 text-[11px] leading-relaxed text-faint">الصوت من أصوات المتصفح نفسها، ويشتغل في المعاينة فقط؛ المتصفحات لا تسمح بتسجيله داخل الملف.</p>
      </Group>
      <Group title="الكتابة تحت الفيديو">
        <div className="flex flex-wrap items-center gap-1.5">
          <Chips
            items={[
              { id: 'on', name: 'تشغيل' },
              { id: 'off', name: 'إيقاف' },
            ]}
            value={s.captions ? 'on' : 'off'}
            onPick={(v) => apply({ captions: v === 'on' })}
          />
          <Chips
            items={[
              { id: 'sm', name: 'صغير' },
              { id: 'md', name: 'وسط' },
              { id: 'lg', name: 'كبير' },
            ]}
            value={s.captionSize}
            onPick={(v) => apply({ captionSize: v })}
          />
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-xs text-muted">لون الكتابة</span>
          {CAPTION_COLORS.map((c) => (
            <button key={c} type="button" aria-label={`لون ${c}`} aria-pressed={s.captionColor === c} onClick={() => apply({ captionColor: c })} style={{ backgroundColor: c }} className={`h-7 w-7 rounded-full border-2 ${s.captionColor === c ? 'scale-110 border-white ring-2 ring-brand' : 'border-white/20'}`} />
          ))}
        </div>
      </Group>
      <Group title="ترجمة الفيلم كله">
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => onExportLangs(CAP_LANGS.map((l) => l.id))} className="bg-brand flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold text-white">
            <Globe className="h-4 w-4" />
            ترجم لكل اللغات ({CAP_LANGS.length})
          </button>
          <button type="button" onClick={() => onExportLangs([s.capLang])} className={`${btn} !py-2.5`}>
            ترجم للغة واحدة
          </button>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-faint">كل نسخة بترجمة بلغتها تُصدَّر كملف فيديو مستقل. المتاح الآن {CAP_LANGS.length} لغات.</p>
      </Group>
    </div>
  );
}

/* ---------------------------------------------------------------------- 6 */
export function EditPanel({ s, apply }: PanelProps) {
  return (
    <div className="space-y-4">
      <Group title="إضافة موسيقى">
        <Chips items={MUSIC_MOODS} value={s.music} onPick={(id) => apply({ music: id })} />
        <p className="mt-1.5 text-[11px] text-faint">موسيقى مولّدة على جهازك حسب المزاج، وتتسجّل داخل الملف.</p>
      </Group>
      <Group title="إضافة فلتر">
        <Chips items={FILTERS} value={s.filter} onPick={(id) => apply({ filter: id })} />
      </Group>
      <Group title="انتقالات">
        <Chips
          items={[
            { id: 'cut', name: 'قص مباشر' },
            { id: 'fade', name: 'تلاشي' },
            { id: 'dissolve', name: 'ذوبان' },
          ]}
          value={s.transition}
          onPick={(id) => apply({ transition: id })}
        />
      </Group>
      <Group title={`تكبير (زوم): ${Math.round(s.zoom * 100)}%`}>
        <input type="range" min={0} max={0.5} step={0.02} value={s.zoom} onChange={(e) => apply({ zoom: Number(e.target.value) })} className="w-full accent-purple-500" />
      </Group>
      <Group title="علامة مائية باسمك">
        <input value={s.watermark} onChange={(e) => apply({ watermark: e.target.value })} maxLength={24} placeholder="اسمك" className={input} />
      </Group>
      <Group title="إضافة نص: كارت العنوان والنهاية">
        <input value={s.title} onChange={(e) => apply({ title: e.target.value })} maxLength={60} placeholder="عنوان الفيلم (فارغ = الفكرة)" className={`${input} mb-2`} />
        <input value={s.end} onChange={(e) => apply({ end: e.target.value })} maxLength={40} placeholder="نص النهاية (فارغ = النهاية)" className={input} />
      </Group>
      <p className="text-[11px] leading-relaxed text-faint">القص واللصق وترتيب المشاهد في لوحة «المشاهد».</p>
    </div>
  );
}

/* ---------------------------------------------------------------------- 7 */
const PLATFORMS = [
  { id: 'youtube', name: 'يوتيوب', url: 'https://www.youtube.com/upload', tag: '#shorts' },
  { id: 'tiktok', name: 'تيك توك', url: 'https://www.tiktok.com/tiktokstudio/upload', tag: '#fyp' },
  { id: 'facebook', name: 'فيسبوك', url: 'https://www.facebook.com/creatorstudio', tag: '#reels' },
  { id: 'instagram', name: 'انستجرام', url: 'https://www.instagram.com/create/select/video/', tag: '#reels' },
];

interface ScheduleItem {
  at: string;
  platforms: string[];
}

export function AccountsPanel({ s }: PanelProps) {
  const { toast } = useApp();
  const [done, setDone] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('ai-arena:published') ?? '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });
  const [when, setWhen] = useState('');
  const [plan, setPlan] = useState<ScheduleItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('ai-arena:schedule') ?? '[]') as ScheduleItem[];
    } catch {
      return [];
    }
  });
  const description = `${s.title || s.idea}\n\nمن استوديو خطوة جديدة في حياتك malakalking\n${PLATFORMS.map((p) => p.tag).join(' ')} #خطوة_جديدة`;
  const saveDone = (id: string, v: boolean) => {
    const next = { ...done, [id]: v };
    setDone(next);
    localStorage.setItem('ai-arena:published', JSON.stringify(next));
    if (v) logPublish('publish');
  };
  const logPublish = (kind: string) => logActivity(kind, s.title || s.idea.slice(0, 40));
  const schedule = async () => {
    if (!when) {
      toast('اختر ميعاد النشر الأول', 'error');
      return;
    }
    const at = new Date(when).getTime();
    const delay = at - Date.now();
    const item: ScheduleItem = { at: when, platforms: PLATFORMS.filter((p) => !done[p.id]).map((p) => p.id) };
    setPlan((p) => [...p, item]);
    localStorage.setItem('ai-arena:schedule', JSON.stringify([...plan, item]));
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') await Notification.requestPermission().catch(() => {});
    if (delay > 0 && delay < 2 ** 31) {
      window.setTimeout(() => {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification('حان ميعاد النشر', { body: `انشر فيلمك: ${s.title || s.idea.slice(0, 40)}` });
        toast('حان ميعاد النشر', 'ok');
      }, delay);
    }
    logPublish('schedule');
    toast('اتسجّل الميعاد — التذكير يشتغل والموقع مفتوح', 'ok');
  };
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-100">النشر المباشر على المنصات يحتاج حسابات مطوّرين وربطًا رسميًا من كل منصة. هنا: نجهّز لك الملف والوصف، ونفتح لك صفحة الرفع في كل منصة، ونتابع معك ما نشرته.</div>
      <Group title="القنوات">
        <ul className="space-y-2">
          {PLATFORMS.map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-2xl border border-white/8 bg-surface p-2.5">
              <span className="flex-1 text-sm font-bold">{p.name}</span>
              <a href={p.url} target="_blank" rel="noreferrer" className={`${btn} !px-2.5`}>
                <ExternalLink className="h-3.5 w-3.5" />
                افتح صفحة الرفع
              </a>
              <label className="flex items-center gap-1 text-[11px] text-muted">
                <input type="checkbox" checked={!!done[p.id]} onChange={(e) => saveDone(p.id, e.target.checked)} className="accent-purple-500" />
                نشرتُه
              </label>
            </li>
          ))}
        </ul>
      </Group>
      <Group title="الوصف والهاشتاجات">
        <textarea readOnly value={description} rows={4} className={`${input} resize-none bg-surface-2 text-xs`} />
        <button type="button" onClick={() => void copyText(description).then((ok) => toast(ok ? 'تم نسخ الوصف' : 'تعذر النسخ', ok ? 'ok' : 'error'))} className={`${btn} mt-2 w-full`}>
          <Copy className="h-4 w-4" />
          نسخ الوصف
        </button>
      </Group>
      <Group title="جدولة النشر (تذكير)">
        <div className="flex gap-2">
          <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={input} />
          <button type="button" onClick={() => void schedule()} className="bg-brand shrink-0 rounded-xl px-4 text-xs font-extrabold text-white">
            سجّل
          </button>
        </div>
        {plan.length > 0 && (
          <ul className="mt-2 space-y-1 text-[11px] text-muted">
            {plan.map((p, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <Check className="h-3 w-3 text-emerald-300" />
                {new Date(p.at).toLocaleString()} — {p.platforms.length} منصة
              </li>
            ))}
          </ul>
        )}
        <p className="mt-1.5 text-[11px] text-faint">التذكير يوصل والإشعارات مفعّلة والموقع مفتوح على هذا الجهاز.</p>
      </Group>
    </div>
  );
}

/* ---------------------------------------------------------------------- 8 */
export interface ExportItem {
  label: string;
  project: FilmProject;
}

export function SavePanel({ s, apply, project, onExport, onExportEpisode, onExportAllEpisodes, results, busy, owner, used, exhausted }: PanelProps & { onExport: (items: ExportItem[]) => void; onExportEpisode: (n: number) => void; onExportAllEpisodes: () => void; results: ExportResultItem[]; busy: boolean; owner: boolean; used: number; exhausted: boolean }) {
  const { vip, setVipOpen } = useApp();
  const [pick, setPick] = useState(1);
  const qualities: { id: Quality; name: string; vip: boolean }[] = [
    { id: '480p', name: '480p', vip: false },
    { id: '720p', name: '720p HD', vip: false },
    { id: '1080p', name: '1080p Full HD', vip: true },
  ];
  const pickQ = (q: Quality) => {
    if (q === '1080p' && !vip) {
      setVipOpen(true);
      return;
    }
    apply({ quality: q });
  };
  const long = project.duration > 180;
  const bitrate = { '480p': long ? 1.2e6 : 2e6, '720p': long ? 2.4e6 : 4e6, '1080p': long ? 4e6 : 8e6, '2160p': 4e6 }[s.quality];
  const size = (project.duration * bitrate) / 8 / 1e6;
  // phones have less memory than computers, so their export limits are lower
  const onPhone = /android|iphone|ipad/i.test(navigator.userAgent);
  const heavy = size > (onPhone ? 100 : 150);
  const tooBig = size > (onPhone ? 200 : 400);
  const episodes = s.type === 'series' ? Array.from({ length: s.episodes }, (_, i) => i + 1) : [];
  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-3 text-xs font-bold ${owner ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200' : exhausted ? 'border-rose-500/30 bg-rose-500/10 text-rose-200' : 'border-white/8 bg-surface text-zinc-200'}`}>
        {owner ? 'المالك: استخدام مفتوح' : `النهارده: ${used} من ${DAILY_LIMIT} فيديو مجاني · الفيديو لغاية ${MAX_FREE_SECONDS} ثانية`}
      </div>
      <Group title="الجودة">
        <div className="flex flex-wrap gap-1.5">
          {qualities.map((q) => (
            <button key={q.id} type="button" aria-pressed={s.quality === q.id} onClick={() => pickQ(q.id)} className={chip(s.quality === q.id)}>
              {q.vip && !vip && <Lock className="me-1 inline h-3 w-3" />}
              {q.name}
            </button>
          ))}
        </div>
      </Group>
      <Group title="المقاس">
        <Chips
          items={[
            { id: '9:16', name: 'طولي 9:16' },
            { id: '4:5', name: '4:5' },
            { id: '1:1', name: 'مربع 1:1' },
            { id: '4:3', name: '4:3' },
            { id: '16:9', name: 'عرضي 16:9' },
          ]}
          value={s.ratio}
          onPick={(id) => apply({ ratio: id })}
        />
      </Group>
      <div className="rounded-2xl border border-white/8 bg-surface p-3 text-[11px] leading-relaxed text-muted">
        الطول: <b className="text-white">{durationLabel(project.duration)}</b> · {project.shots.filter((x) => x.enabled).length} مشهد · الحجم التقريبي <b className="text-white">{size >= 1024 ? `${(size / 1024).toFixed(1)} جيجا` : `${Math.round(size)} ميجا`}</b>
        <br />
        التصدير على جهازك ويستغرق دقائق حسب طول الفيلم — أبقِ التبويب مفتوحًا.
      </div>
      {(heavy || tooBig) && (
        <p className={`rounded-2xl border p-3 text-[11px] leading-relaxed ${tooBig ? 'border-rose-500/30 bg-rose-500/10 text-rose-200' : 'border-amber-500/25 bg-amber-500/10 text-amber-100'}`}>
          {tooBig
            ? onPhone
              ? 'الحجم كبير على الموبايل وممكن يجمّد الصفحة — قلّل الجودة أو المدة، أو استخدم كمبيوتر.'
              : 'الحجم كبير على المتصفح وممكن يجمّد الصفحة — قلّل الجودة أو المدة.'
            : 'حجم كبير: التصدير هيستغرق وقت طويل، وأبقِ التبويب مفتوحًا.'}
        </p>
      )}
      <button type="button" disabled={busy || tooBig || exhausted} onClick={() => onExport([{ label: s.type === 'series' ? `الحلقة ${project.episode}` : 'الفيلم', project }])} className="bg-brand shadow-brand btn-sheen flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-extrabold text-white disabled:opacity-60">
        <span>{busy ? 'جاري التصدير…' : exhausted ? `خلصت ${DAILY_LIMIT} فيديو النهارده — كمل بكرة` : 'احفظ الفيلم (فيديو)'}</span>
      </button>
      {episodes.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          <select value={pick} onChange={(e) => setPick(Number(e.target.value))} className={input} aria-label="الحلقة">
            {episodes.map((n) => (
              <option key={n} value={n}>
                الحلقة {n}
              </option>
            ))}
          </select>
          <button type="button" disabled={busy} onClick={() => onExportEpisode(pick)} className={`${btn} !py-2.5`}>
            صدّر الحلقة {pick}
          </button>
          <button type="button" disabled={busy} onClick={onExportAllEpisodes} className={`${btn} !py-2.5 col-span-2`}>
            صدّر كل الحلقات ({episodes.length}) — يستغرق وقتًا طويلًا
          </button>
        </div>
      )}
      {results.length > 0 && (
        <Group title="الملفات الجاهزة (محفوظة في أعمالي)">
          <ul className="space-y-2">
            {results.map((r) => (
              <li key={r.id} className="rounded-2xl border border-white/8 bg-surface p-2.5">
                <video src={r.url} poster={r.poster} controls className="w-full rounded-xl bg-black" />
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="min-w-0 flex-1 truncate text-xs font-bold">{r.label}</span>
                  <span className="text-[11px] text-faint" dir="ltr">
                    {r.ext} · {(r.blob.size / 1e6).toFixed(1)} MB
                  </span>
                  <button type="button" onClick={() => void r.download()} className={`${btn} !px-2 !py-1`}>
                    تنزيل
                  </button>
                  <button type="button" onClick={() => void r.share()} className={`${btn} !px-2 !py-1`} aria-label="مشاركة">
                    مشاركة
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Group>
      )}
      <p className="text-[11px] leading-relaxed text-faint">التنزيل يحفظ على الجهاز اللي فتحت منه (موبايل أو كمبيوتر)، وزر مشاركة يبعته لتطبيقات الموبايل.</p>
    </div>
  );
}

export interface ExportResultItem {
  id: string;
  label: string;
  blob: Blob;
  url: string;
  poster: string;
  ext: string;
  download: () => void;
  share: () => Promise<void>;
}

