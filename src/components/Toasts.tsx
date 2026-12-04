import { AlertCircle, Check, Info } from 'lucide-react';
import { useApp } from '../store';

export function Toasts() {
  const { toasts } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-8">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-rise pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-surface-3/95 px-4 py-2 text-sm font-semibold shadow-xl backdrop-blur"
        >
          {t.kind === 'ok' ? <Check className="h-4 w-4 text-emerald-400" /> : t.kind === 'error' ? <AlertCircle className="h-4 w-4 text-rose-400" /> : <Info className="h-4 w-4 text-purple-300" />}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}
