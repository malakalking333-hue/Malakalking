import { useEffect, useState } from 'react';
import { Clock, Film, Layers, Sparkles, X } from 'lucide-react';
import { useApp } from '../store';

const PERKS = [
  { icon: Sparkles, title: 'بدون علامة مائية', desc: 'فيديوهات وصور نظيفة جاهزة للنشر' },
  { icon: Film, title: 'دقة 1080p HD', desc: 'تفاصيل أوضح في كل لقطة' },
  { icon: Clock, title: 'مدة حتى 8 ثوانٍ', desc: 'لقطات أطول لمشاهد أكثر اكتمالًا' },
  { icon: Layers, title: 'حفظ غير محدود', desc: 'كل أعمالك تبقى على جهازك' },
];

const PLANS = [
  { id: 'monthly', name: 'شهري', price: '99', unit: 'ج.م / شهر' },
  { id: 'yearly', name: 'سنوي', price: '799', unit: 'ج.م / سنة', badge: 'وفّر 33%' },
] as const;

export function VipSheet() {
  const { vipOpen, setVipOpen, vip, setVip, setDuration, toast } = useApp();
  const [plan, setPlan] = useState<'monthly' | 'yearly'>('yearly');

  useEffect(() => {
    if (!vipOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVipOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [vipOpen, setVipOpen]);

  if (!vipOpen) return null;

  const activate = () => {
    if (vip) {
      setVip(false);
      setDuration(6);
      toast('تم إلغاء تجربة VIP', 'info');
    } else {
      setVip(true);
      setDuration(8);
      toast('تم تفعيل تجربة VIP المجانية', 'ok');
    }
    setVipOpen(false);
  };

  return (
    <div
      className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center"
      onClick={() => setVipOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="عضوية VIP"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-ink-2 p-5 shadow-2xl sm:max-w-md sm:animate-pop sm:rounded-3xl sm:p-6"
      >
        <button
          type="button"
          onClick={() => setVipOpen(false)}
          aria-label="إغلاق"
          className="absolute end-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-white transition hover:bg-black/50"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="bg-brand rounded-2xl p-4 text-white">
          <div className="flex items-center gap-2 text-lg font-black">
            <Sparkles className="h-5 w-5" />
            <span dir="ltr">malakalking VIP</span>
          </div>
          <p className="mt-1 text-sm text-white/90">كل المميزات مفتوحة، وبدون علامة مائية</p>
        </div>

        <ul className="mt-4 space-y-3">
          {PERKS.map((p) => {
            const Icon = p.icon;
            return (
              <li key={p.title} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-purple-300">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold">{p.title}</p>
                  <p className="text-xs text-muted">{p.desc}</p>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="الباقة">
          {PLANS.map((p) => {
            const active = plan === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPlan(p.id)}
                className={`relative rounded-2xl border p-3 text-start transition ${active ? 'border-brand bg-brand/12' : 'border-white/10 bg-surface hover:border-white/20'}`}
              >
                {'badge' in p && <span className="bg-brand absolute -top-2.5 end-3 rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white">{p.badge}</span>}
                <p className="text-xs font-bold text-muted">{p.name}</p>
                <p className="mt-0.5 text-xl font-black">
                  {p.price} <span className="text-xs font-semibold text-muted">{p.unit}</span>
                </p>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={activate}
          className="bg-brand shadow-brand btn-sheen mt-4 w-full rounded-2xl py-3.5 text-sm font-extrabold text-white transition hover:brightness-110"
        >
          {vip ? 'إلغاء تجربة VIP' : 'ابدأ التجربة المجانية (7 أيام)'}
        </button>
        <p className="mt-2.5 text-center text-[11px] text-faint">نسخة تجريبية — لا يوجد دفع فعلي ولا يتم خصم أي مبالغ.</p>
      </div>
    </div>
  );
}
