import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { galleryToMedia, useApp } from '../store';
import { GALLERY } from '../data/gallery';
import { SECTIONS } from '../data/sections';
import { PromptComposer } from './PromptComposer';
import { GalleryGrid } from './GalleryGrid';

/** A home section: cover, ready-made prompts, the composer (all types and sizes) and its gallery. */
export function SectionView() {
  const { section, closeSection, setPrompt, setStyle, setKind, mine } = useApp();
  const def = SECTIONS.find((s) => s.id === section) ?? null;

  useEffect(() => {
    if (!def) return;
    setPrompt(def.prompt);
    setStyle(def.style);
    setKind('video');
    window.scrollTo({ top: 0 });
  }, [def, setPrompt, setStyle, setKind]);

  if (!def) return null;

  const items = [...mine, ...GALLERY.filter(def.matches).map(galleryToMedia)];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
      <button
        type="button"
        onClick={closeSection}
        className="flex items-center gap-1.5 rounded-full border border-white/10 bg-surface px-3.5 py-1.5 text-xs font-bold text-muted transition hover:text-white"
      >
        <ArrowRight className="h-3.5 w-3.5" />
        <span>الرئيسية</span>
      </button>

      <div className="relative mt-3 overflow-hidden rounded-3xl border border-white/8">
        <img src={def.image} alt="" className="h-36 w-full object-cover sm:h-52" />
        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-transparent" />
        <div className="absolute inset-x-4 bottom-4">
          <h1 className="text-2xl font-black sm:text-4xl">{def.title}</h1>
          <p className="mt-1 text-xs text-zinc-200 sm:text-sm">{def.subtitle}</p>
        </div>
      </div>

      <div className="mx-auto mt-5 max-w-3xl">
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          <span className="me-1 text-xs font-bold text-muted">{def.moods ? 'اختر مزاجك:' : 'أمثلة جاهزة للتعديل:'}</span>
          {def.moods
            ? def.moods.map((m) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => setPrompt(m.prompt)}
                  className="rounded-full border border-brand/30 bg-brand/12 px-3 py-1.5 text-xs font-bold text-purple-200 transition hover:bg-brand/25"
                >
                  {m.label}
                </button>
              ))
            : def.examples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setPrompt(ex)}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-muted transition hover:border-white/20 hover:text-white"
                >
                  {ex}
                </button>
              ))}
        </div>
        <PromptComposer hideSuggestions />
      </div>

      {items.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-extrabold sm:text-xl">محتوى القسم</h2>
          <GalleryGrid items={items} />
        </section>
      )}
    </div>
  );
}
