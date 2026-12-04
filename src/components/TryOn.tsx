import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { useApp } from '../store';
import { downloadBlob } from '../lib/helpers';
import { GARMENT_COLORS, GARMENTS, garmentSvg, type Garment, type GarmentId } from './garments';

interface Anchor {
  x: number;
  y: number;
  s: number;
}
interface Model {
  id: string;
  name: string;
  src: string;
  thumb: string;
  top: Anchor;
  head: Anchor;
}

const photo = (id: number, w: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

const MODELS: Model[] = [
  { id: 'm2', name: 'موديل 1', src: photo(13568592, 900), thumb: photo(13568592, 240), top: { x: 0.45, y: 0.275, s: 0.9 }, head: { x: 0.45, y: 0.215, s: 1 } },
  { id: 'm4', name: 'موديل 2', src: photo(31215272, 900), thumb: photo(31215272, 240), top: { x: 0.44, y: 0.215, s: 1 }, head: { x: 0.44, y: 0.115, s: 1 } },
  { id: 'm3', name: 'موديل 3', src: photo(40529645, 900), thumb: photo(40529645, 240), top: { x: 0.52, y: 0.175, s: 1.15 }, head: { x: 0.525, y: 0.07, s: 1.05 } },
  { id: 'm1', name: 'موديل 4', src: photo(31046827, 900), thumb: photo(31046827, 240), top: { x: 0.39, y: 0.25, s: 1 }, head: { x: 0.39, y: 0.18, s: 1 } },
];

const CUSTOM: Model = { id: 'custom', name: 'صورتك', src: '', thumb: '', top: { x: 0.5, y: 0.3, s: 1 }, head: { x: 0.5, y: 0.14, s: 1 } };

interface Pos {
  x: number;
  y: number;
  s: number;
  r: number;
}

function presetFor(m: Model, g: Garment): Pos {
  const a = g.kind === 'top' || g.kind === 'dress' ? m.top : m.head;
  return { x: a.x, y: g.kind === 'head' ? a.y - 0.03 : a.y, s: a.s, r: 0 };
}

function loadImage(src: string, cors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (cors) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = src;
  });
}

export function TryOn() {
  const { toast } = useApp();
  const [garment, setGarment] = useState<GarmentId>('tee');
  const [color, setColor] = useState(GARMENT_COLORS[0]);
  const [modelId, setModelId] = useState(MODELS[0].id);
  const [custom, setCustom] = useState<string | null>(null);
  const [pos, setPos] = useState<Pos>(() => presetFor(MODELS[0], GARMENTS[0]));
  const [saving, setSaving] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const g = GARMENTS.find((x) => x.id === garment)!;
  const model = modelId === 'custom' && custom ? { ...CUSTOM, src: custom, thumb: custom } : (MODELS.find((m) => m.id === modelId) ?? MODELS[0]);
  const isCustom = model.id === 'custom';

  useEffect(() => {
    return () => {
      if (custom) URL.revokeObjectURL(custom);
    };
  }, [custom]);

  const selectModel = (m: Model) => {
    setModelId(m.id);
    setPos(presetFor(m, g));
  };

  const selectGarment = (next: Garment) => {
    setGarment(next.id);
    if (next.kind !== g.kind) setPos(presetFor(model, next));
  };

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      toast('اختر ملف صورة', 'error');
      return;
    }
    setCustom((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(f);
    });
    setModelId('custom');
    setPos(presetFor(CUSTOM, g));
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: pos.x, oy: pos.y };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const stage = stageRef.current;
    if (!d || !stage) return;
    const r = stage.getBoundingClientRect();
    setPos((p) => ({ ...p, x: d.ox + (e.clientX - d.x) / r.width, y: d.oy + (e.clientY - d.y) / r.height }));
  };
  const up = () => {
    drag.current = null;
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const W = 1080;
      const H = 1620;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const x = c.getContext('2d');
      if (!x) throw new Error('canvas');
      const img = await loadImage(model.src, !isCustom);
      const k = Math.max(W / img.width, H / img.height);
      const dw = img.width * k;
      const dh = img.height * k;
      x.fillStyle = '#000';
      x.fillRect(0, 0, W, H);
      x.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      const gw = 0.42 * W * g.baseScale * pos.s;
      const gh = gw * (g.h / g.w);
      const svg = garmentSvg(garment, color, true);
      const gi = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, false);
      x.translate(pos.x * W, pos.y * H);
      x.rotate((pos.r * Math.PI) / 180);
      x.drawImage(gi, -gw / 2, -gh * g.anchorY, gw, gh);
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
      if (!blob) throw new Error('blob');
      downloadBlob(blob, 'ai-arena-tryon.png');
      toast('تم حفظ الصورة', 'ok');
    } catch {
      toast('تعذر حفظ الصورة — جرّب رفع صورتك', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-5xl px-4 pt-6 sm:px-6">
      <header>
        <h1 className="text-2xl font-black sm:text-3xl">تجربة ملابس</h1>
        <p className="mt-1 text-sm text-muted">اختر القطعة واللون، ثم اسحبها فوق الصورة وكبّرها لتناسب الجسم.</p>
      </header>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className="mx-auto w-full max-w-[272px] sm:max-w-[340px]">
          <div ref={stageRef} className="relative aspect-[2/3] w-full overflow-hidden rounded-3xl border border-white/10 bg-surface-2 shadow-2xl">
            <img src={model.src} alt={model.name} crossOrigin={isCustom ? undefined : 'anonymous'} draggable={false} className="h-full w-full select-none object-cover" />
            <div
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              role="application"
              aria-label={`اسحب ${g.name} لتغيير موضعه`}
              style={{
                left: `${pos.x * 100}%`,
                top: `${pos.y * 100}%`,
                width: `${42 * g.baseScale * pos.s}%`,
                transform: `translate(-50%, ${-g.anchorY * 100}%) rotate(${pos.r}deg)`,
                transformOrigin: `50% ${g.anchorY * 100}%`,
                filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.4))',
              }}
              className="absolute cursor-grab touch-none select-none active:cursor-grabbing [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: garmentSvg(garment, color) }}
            />
            <span className="pointer-events-none absolute bottom-2.5 start-2.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] text-white/90 backdrop-blur-sm">اسحب القطعة لتحريكها</span>
          </div>
        </div>

        {/* min-w-0 lets the horizontally scrollable rows below shrink inside the grid track */}
        <div className="min-w-0 space-y-5">
          <div>
            <h2 className="mb-2 text-sm font-extrabold">القطعة</h2>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-3" role="radiogroup" aria-label="القطعة">
              {GARMENTS.map((item) => {
                const active = item.id === garment;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => selectGarment(item)}
                    className={`flex w-24 shrink-0 flex-col items-center gap-1 rounded-2xl border p-2 transition lg:w-auto ${
                      active ? 'border-brand bg-brand/12' : 'border-white/8 bg-surface hover:border-white/20'
                    }`}
                  >
                    <span className="flex h-16 w-full items-center justify-center [&>svg]:h-full [&>svg]:w-auto" dangerouslySetInnerHTML={{ __html: garmentSvg(item.id, color) }} />
                    <span className="text-xs font-bold">{item.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="mb-2 text-sm font-extrabold">اللون</h2>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="اللون">
              {GARMENT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  aria-label={`لون ${c}`}
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-8 w-8 rounded-full border-2 transition ${color === c ? 'scale-110 border-white ring-2 ring-brand' : 'border-white/20 hover:scale-105'}`}
                />
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-2 text-sm font-extrabold">الصورة</h2>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectModel(m)}
                  aria-pressed={model.id === m.id}
                  aria-label={m.name}
                  className={`h-20 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition ${model.id === m.id ? 'border-brand' : 'border-transparent opacity-70 hover:opacity-100'}`}
                >
                  <img src={m.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={`flex h-20 w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-[10px] font-bold transition ${
                  isCustom ? 'border-brand text-purple-300' : 'border-white/20 text-muted hover:border-white/40 hover:text-white'
                }`}
              >
                <Upload className="h-4 w-4" />
                <span>صورتك</span>
              </button>
              <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block rounded-2xl border border-white/8 bg-surface p-3">
              <span className="flex justify-between text-xs font-bold text-muted">
                <span>الحجم</span>
                <span dir="ltr">{Math.round(pos.s * 100)}%</span>
              </span>
              <input type="range" min={0.4} max={2} step={0.02} value={pos.s} onChange={(e) => setPos((p) => ({ ...p, s: Number(e.target.value) }))} className="mt-2 w-full accent-purple-500" />
            </label>
            <label className="block rounded-2xl border border-white/8 bg-surface p-3">
              <span className="flex justify-between text-xs font-bold text-muted">
                <span>الدوران</span>
                <span dir="ltr">{pos.r}°</span>
              </span>
              <input type="range" min={-30} max={30} step={1} value={pos.r} onChange={(e) => setPos((p) => ({ ...p, r: Number(e.target.value) }))} className="mt-2 w-full accent-purple-500" />
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="bg-brand shadow-brand flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              <span>{saving ? 'جاري الحفظ…' : 'حفظ الصورة'}</span>
            </button>
            <button
              type="button"
              onClick={() => setPos(presetFor(model, g))}
              aria-label="إعادة الضبط"
              className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-surface px-4 text-sm font-bold text-muted transition hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="hidden sm:inline">إعادة ضبط</span>
            </button>
          </div>

          <p className="text-xs leading-relaxed text-faint">تركيب يدوي تجريبي — النتيجة تعتمد على مطابقتك للقطعة مع الصورة. الصور الجاهزة من Pexels.</p>
        </div>
      </div>
    </section>
  );
}
