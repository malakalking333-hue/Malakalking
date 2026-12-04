import { BookOpen, Film, Home, Image as ImageIcon, Settings, Shirt, Sparkles, User } from 'lucide-react';
import { useApp } from '../store';
import type { TabId } from '../types';
import { BrandLogo } from './BrandLogo';
import { LanguageButton } from './LanguageMenu';

/** Tabs of the bottom bar (phones and tablets). */
export const TABS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'images', label: 'صور', icon: ImageIcon },
  { id: 'videos', label: 'فيديو', icon: Film },
  { id: 'tryon', label: 'تجربة ملابس', icon: Shirt },
  { id: 'account', label: 'حسابي', icon: User },
];

export function Header() {
  const { tab, setTab, vip, setVipOpen } = useApp();
  const link = (active: boolean) =>
    `flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold transition ${active ? 'bg-white/10 text-white' : 'text-muted hover:bg-white/5 hover:text-white'}`;

  return (
    <header className="glass sticky top-0 z-30 border-b border-white/6">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-6">
        <button
          type="button"
          onClick={() => setTab('home')}
          className="flex items-center gap-2.5 rounded-full text-start sm:gap-3"
          aria-label="خطوة جديدة في حياتك malakalking — الصفحة الرئيسية"
        >
          <BrandLogo className="h-14 w-14 drop-shadow-[0_4px_12px_rgba(16,185,129,0.4)] sm:h-16 sm:w-16" />
          <span className="hidden flex-col leading-tight sm:flex lg:hidden xl:flex">
            <span className="text-base font-black text-white">خطوة جديدة في حياتك</span>
            <span dir="ltr" className="text-end text-sm font-bold italic text-[#ffd84a]">
              malakalking
            </span>
          </span>
        </button>

        {/* full navigation on wide screens; phones and tablets use the bottom bar */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="التنقل الرئيسي">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined} className={link(tab === t.id)}>
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
          <button type="button" onClick={() => setTab('settings')} aria-current={tab === 'settings' ? 'page' : undefined} className={link(tab === 'settings')}>
            <Settings className="h-4 w-4" />
            <span>الإعدادات</span>
          </button>
          <button type="button" onClick={() => setTab('library')} aria-current={tab === 'library' ? 'page' : undefined} className={link(tab === 'library')}>
            <BookOpen className="h-4 w-4" />
            <span>المكتبة</span>
          </button>
        </nav>

        <div className="flex items-center gap-2">
          <LanguageButton />
          <button
            type="button"
            onClick={() => setVipOpen(true)}
            className="bg-brand shadow-brand flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold text-white transition hover:brightness-110 active:scale-95 sm:text-sm"
            aria-label={vip ? 'عضوية VIP مفعّلة' : 'ترقية إلى VIP'}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span dir="ltr">VIP</span>
            {vip && <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden />}
          </button>
        </div>
      </div>
    </header>
  );
}
