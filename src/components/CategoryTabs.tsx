import { Flame } from 'lucide-react';
import { useApp } from '../store';
import type { CategoryId } from '../types';

const CATS: { id: CategoryId; label: string; hot?: boolean }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'trend', label: 'ترند', hot: true },
  { id: 'cinematic', label: 'سينمائي' },
  { id: 'anime', label: 'انمي' },
  { id: 'dance', label: 'رقص' },
  { id: 'comedy', label: 'كوميدي' },
];

export function CategoryTabs() {
  const { category, setCategory } = useApp();
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto py-0.5" role="group" aria-label="التصنيفات">
      {CATS.map((c) => {
        const active = category === c.id;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={active}
            onClick={() => setCategory(c.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm transition ${
              active ? 'bg-white font-bold text-black' : 'bg-surface text-muted hover:text-white'
            }`}
          >
            {c.hot && <Flame className={`h-3.5 w-3.5 ${active ? 'text-orange-500' : 'text-orange-400'}`} />}
            <span>{c.label}</span>
          </button>
        );
      })}
    </div>
  );
}
