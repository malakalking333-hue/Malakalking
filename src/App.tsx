import { useEffect, useMemo, useState } from 'react';
import { AppProvider, galleryToMedia, useApp } from './store';
import { GALLERY } from './data/gallery';
import { SECTIONS, type SectionDef } from './data/sections';
import type { MediaItem } from './types';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { PromptComposer } from './components/PromptComposer';
import { CategoryTabs } from './components/CategoryTabs';
import { GalleryGrid } from './components/GalleryGrid';
import { Viewer } from './components/Viewer';
import { GenerationSheet } from './components/GenerationSheet';

import { SectionView } from './components/SectionView';
import { VipSheet } from './components/VipSheet';
import { Toasts } from './components/Toasts';
import { TryOn } from './components/TryOn';
import { Account } from './components/Account';
import { AuthScreen } from './components/AuthScreen';
import { SettingsPage } from './components/SettingsPage';
import { LibraryPage } from './components/LibraryPage';
import { Studio } from './components/Studio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { I18nProvider } from './i18n';
import { BrandLogo } from './components/BrandLogo';


function Hero() {
  return (
    <section className="relative overflow-hidden px-4 pb-5 pt-7 text-center sm:pb-8 sm:pt-12">
      <div aria-hidden className="animate-drift pointer-events-none absolute -top-28 left-1/2 h-72 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-emerald-500/20 blur-3xl" />
      <BrandLogo large className="relative mx-auto h-36 w-36 drop-shadow-[0_12px_30px_rgba(16,185,129,0.4)] sm:h-52 sm:w-52" />
      <h1 className="relative mt-4 text-[30px] font-black leading-[1.25] tracking-tight sm:text-5xl lg:text-6xl">
        خطوة جديدة
        <span className="text-brand block sm:inline"> في حياتك</span>
      </h1>
      <p dir="ltr" className="relative mt-2 text-lg font-extrabold italic text-[#ffd84a] sm:text-2xl">
        – malakalking
      </p>
      <p className="relative mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-base">حوّل أي فكرة في دماغك لفيديو وصورة في ثواني بالذكاء الاصطناعي</p>
    </section>
  );
}

/** The six home sections: each with a cover, "enter" and "edit and create". */
function SectionsGrid() {
  const { openSection, openDraft, adult, setAdult } = useApp();
  const [gate, setGate] = useState<{ def: SectionDef; action: 'enter' | 'create' } | null>(null);

  const run = (def: SectionDef, action: 'enter' | 'create') => {
    if (action === 'enter') openSection(def.id);
    else openDraft({ section: def.id, prompt: def.prompt, style: def.style });
  };

  const go = (def: SectionDef, action: 'enter' | 'create') => {
    if (def.adult && !adult) {
      setGate({ def, action });
      return;
    }
    run(def, action);
  };

  const confirm = () => {
    if (!gate) return;
    setAdult(true);
    const { def, action } = gate;
    setGate(null);
    run(def, action);
  };

  return (
    <section className="mx-auto mt-8 w-full max-w-6xl px-4 sm:px-6" aria-labelledby="sections-title">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 id="sections-title" className="text-lg font-extrabold sm:text-xl">
          الأقسام
        </h2>
        <span className="text-xs text-faint">اختر قسمًا وابدأ منه</span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {SECTIONS.map((s) => (
          <article key={s.id} className="group flex flex-col overflow-hidden rounded-3xl border border-white/8 bg-surface transition hover:border-white/20">
            <button type="button" onClick={() => go(s, 'enter')} className="relative block aspect-[16/10] w-full overflow-hidden text-start" aria-label={`ادخل قسم ${s.title}`}>
              <img src={s.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
              {s.adult && (
                <span dir="ltr" className="absolute end-2.5 top-2.5 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                  +18
                </span>
              )}
              <h3 className="absolute inset-x-3 bottom-2.5 text-sm font-black text-white sm:text-lg">{s.title}</h3>
            </button>
            <p className="line-clamp-2 px-3 pt-2.5 text-[11px] leading-relaxed text-muted sm:text-xs">{s.subtitle}</p>
            <div className="mt-auto flex flex-col gap-1.5 p-3 sm:flex-row">
              <button type="button" onClick={() => go(s, 'enter')} className="bg-brand flex-1 rounded-xl py-2 text-xs font-extrabold text-white transition hover:brightness-110">
                ادخل القسم
              </button>
              <button
                type="button"
                onClick={() => go(s, 'create')}
                className="flex-1 rounded-xl border border-white/12 bg-surface-2 py-2 text-xs font-bold text-zinc-200 transition hover:border-brand/50 hover:text-white"
              >
                تعديل وإنشاء فيديو
              </button>
            </div>
          </article>
        ))}
      </div>

      {gate && (
        <div
          className="animate-fade fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setGate(null)}
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد العمر"
        >
          <div onClick={(e) => e.stopPropagation()} className="animate-pop w-full max-w-sm rounded-3xl border border-white/10 bg-ink-2 p-5 shadow-2xl">
            <span dir="ltr" className="inline-block rounded-full bg-rose-500 px-2.5 py-0.5 text-xs font-extrabold text-white">
              +18
            </span>
            <h3 className="mt-3 text-lg font-extrabold">قسم للكبار</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">هذا القسم مخصص لمن هم 18 سنة فأكثر، ويعرض مشاهد إثارة وجريمة وأكشن. هل تود المتابعة؟</p>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={confirm} className="bg-brand shadow-brand flex-1 rounded-2xl py-2.5 text-sm font-extrabold text-white">
                نعم، عمري 18+
              </button>
              <button type="button" onClick={() => setGate(null)} className="flex-1 rounded-2xl border border-white/10 bg-surface py-2.5 text-sm font-bold text-muted">
                رجوع
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function MediaTab({ type }: { type: 'image' | 'video' }) {
  const { category, mine } = useApp();
  const items = useMemo(() => {
    const all: MediaItem[] = [...mine, ...GALLERY.map(galleryToMedia)];
    return all.filter((i) => i.type === type && (category === 'all' || i.mine || i.categories?.includes(category)));
  }, [type, category, mine]);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6">
      <header className="mb-4">
        <h1 className="text-2xl font-black sm:text-3xl">{type === 'image' ? 'صور' : 'فيديو'}</h1>
        <p className="mt-1 text-sm text-muted">
          {type === 'image' ? 'لقطات وصور ملهمة — اضغط على أي صورة لتجربة وصفها' : 'مقاطع قصيرة ملهمة — مرّر المؤشر للمعاينة أو اضغط للتكبير'}
        </p>
      </header>
      <CategoryTabs />
      <div className="mt-4">
        <GalleryGrid items={items} emptyText="لا يوجد محتوى في هذا التصنيف بعد" />
      </div>
    </section>
  );
}

function Shell() {
  const { user, tab, category, mine, section, studio, toast } = useApp();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab]);

  // Errors caught anywhere are announced once instead of failing silently.
  useEffect(() => {
    const onError = (e: Event) => toast(`حصل خطأ وتم تسجيله: ${(e as CustomEvent<string>).detail.slice(0, 60)}`, 'error');
    window.addEventListener('app:error', onError);
    return () => window.removeEventListener('app:error', onError);
  }, [toast]);

  // Site protection: no right-click menu on media and no dragging media out of the site.
  useEffect(() => {
    const onContext = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (el && el.closest('img, video, canvas')) e.preventDefault();
    };
    const onDrag = (e: DragEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (el && el.closest('img, video, canvas')) e.preventDefault();
    };
    document.addEventListener('contextmenu', onContext);
    document.addEventListener('dragstart', onDrag);
    return () => {
      document.removeEventListener('contextmenu', onContext);
      document.removeEventListener('dragstart', onDrag);
    };
  }, []);

  const homeItems = useMemo(() => {
    const all: MediaItem[] = [...mine, ...GALLERY.map(galleryToMedia)];
    return category === 'all' ? all : all.filter((i) => i.mine || i.categories?.includes(category));
  }, [category, mine]);

  // The whole app is behind the login page (after every hook, so the hook order never changes).
  if (!user) return <AuthScreen />;

  return (
    <div className="min-h-dvh bg-ink text-zinc-50">
      <Header />
      <main className="pb-8 lg:pb-10">
        <ErrorBoundary key={`${tab}:${section ?? ''}`}>
        {section ? (
          <SectionView />
        ) : (
          <>
            {tab === 'home' && (
              <>
                <Hero />
                <PromptComposer />
                <SectionsGrid />
                <section className="mx-auto mt-8 w-full max-w-6xl px-4 sm:px-6">
                  <div className="mb-3 flex items-end justify-between gap-3">
                    <h2 className="text-lg font-extrabold sm:text-xl">إلهام</h2>
                    <span className="text-xs text-faint">مختارات تجريبية</span>
                  </div>
                  <CategoryTabs />
                  <div className="mt-4">
                    <GalleryGrid items={homeItems} />
                  </div>
                </section>
              </>
            )}
            {tab === 'images' && <MediaTab type="image" />}
            {tab === 'videos' && <MediaTab type="video" />}
            {tab === 'tryon' && <TryOn />}
            {tab === 'account' && <Account />}
            {tab === 'settings' && <SettingsPage />}
            {tab === 'library' && <LibraryPage />}
          </>
        )}
        </ErrorBoundary>
      </main>
      <footer className="px-4 pb-24 text-center text-[11px] leading-relaxed text-faint lg:pb-6">
        <span dir="ltr">© 2026 malakalking</span>
        {' · '}
        <span>خطوة جديدة في حياتك</span>
        {' — '}
        <span>جميع الحقوق محفوظة</span>
      </footer>
      <BottomNav />
      <Viewer />
      {studio.open && (
        <ErrorBoundary label="studio">
          <Studio />
        </ErrorBoundary>
      )}
      <GenerationSheet />
      <VipSheet />
      <Toasts />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AppProvider>
        <Shell />
      </AppProvider>
    </I18nProvider>
  );
}
