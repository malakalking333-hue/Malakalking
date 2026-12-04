import { useApp } from '../store';
import { TABS } from './Header';

export function BottomNav() {
  const { tab, setTab } = useApp();
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="glass fixed inset-x-0 bottom-0 z-30 border-t border-white/8 lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto grid max-w-md grid-cols-5 px-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center gap-1 py-2 text-[11px] transition ${active ? 'font-bold text-white' : 'font-medium text-faint hover:text-muted'}`}
            >
              <span className={`flex h-8 w-12 items-center justify-center rounded-xl transition ${active ? 'bg-brand shadow-brand' : ''}`}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="max-w-full truncate px-1">{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
