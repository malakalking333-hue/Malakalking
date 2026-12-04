import { useMemo, useState } from 'react';
import { Crown, LogOut, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { useApp, galleryToMedia } from '../store';
import { GALLERY } from '../data/gallery';
import { GalleryGrid } from './GalleryGrid';

export function Account() {
  const { user, logout, setTab, quality, mine, saved, vip, setVipOpen, name, setName, autoplay, setAutoplay, clearAll, toast } = useApp();
  const [confirm, setConfirm] = useState(false);
  const savedItems = useMemo(() => GALLERY.filter((g) => saved.includes(g.id)).map(galleryToMedia), [saved]);

  const stats = [
    { label: 'أعمالك', value: String(mine.length) },
    { label: 'المحفوظات', value: String(saved.length) },
    { label: 'الدقة', value: quality === '2160p' ? '4K' : quality },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 pt-6 sm:px-6">
      <section className="flex items-center gap-4 rounded-3xl border border-white/8 bg-surface p-4 sm:p-5">
        <div className="bg-brand flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-2xl font-black text-white">{name.trim()[0] || 'ز'}</div>
        <div className="min-w-0 flex-1">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            aria-label="الاسم"
            placeholder="اسمك"
            className="w-full rounded-lg bg-transparent text-lg font-extrabold outline-none focus:bg-white/5"
          />
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
            {vip && <Crown className="h-3.5 w-3.5 text-purple-300" />}
            <span>{vip ? 'عضو VIP — تجربة مجانية' : 'حساب مجاني'}</span>
            {user && (
              <span dir="ltr" className="text-faint">
                · {user.email}
              </span>
            )}
          </p>
        </div>
        <button type="button" onClick={() => setVipOpen(true)} className="bg-brand shadow-brand flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold text-white transition hover:brightness-110">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{vip ? 'إدارة' : 'ترقية'}</span>
        </button>
      </section>

      <button
        type="button"
        onClick={() => setTab('settings')}
        className="flex w-full items-center justify-between gap-3 rounded-3xl border border-white/8 bg-surface p-4 text-start transition hover:border-white/20"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold">الإعدادات والخصوصية</span>
            <span className="block text-xs text-muted">اللغة، حماية الموقع، وبيانات المالك</span>
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-bold text-muted">فتح</span>
      </button>

      <section className="grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-white/8 bg-surface p-3 text-center">
            <p className="text-xl font-black sm:text-2xl" dir="ltr">
              {s.value}
            </p>
            <p className="mt-0.5 text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-extrabold">أعمالي</h2>
        <GalleryGrid items={mine} emptyText="لم تنشئ شيئًا بعد — اكتب وصفًا في الصفحة الرئيسية واضغط «إنشاء فيديو»" />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-extrabold">المحفوظات</h2>
        <GalleryGrid items={savedItems} emptyText="لا توجد محفوظات — افتح أي عنصر في المعرض واضغط «حفظ»" />
      </section>

      <section className="overflow-hidden rounded-3xl border border-white/8 bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-white/6 px-4 py-3.5">
          <div>
            <p className="text-sm font-bold">تسجيل الخروج</p>
            <p className="text-xs text-muted" dir="ltr">
              {user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-surface-2 px-3 py-1.5 text-xs font-bold text-muted transition hover:border-brand/50 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>خروج</span>
          </button>
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-white/6 px-4 py-3.5">
          <div>
            <p className="text-sm font-bold">معاينة الفيديو عند المرور</p>
            <p className="text-xs text-muted">تشغيل تلقائي للمقاطع في المعرض على الكمبيوتر</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoplay}
            aria-label="معاينة الفيديو عند المرور"
            onClick={() => setAutoplay(!autoplay)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition ${autoplay ? 'bg-brand' : 'bg-surface-3'}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${autoplay ? 'start-1' : 'start-6'}`} />
          </button>
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <div>
            <p className="text-sm font-bold">حذف كل أعمالي</p>
            <p className="text-xs text-muted">تُحفظ الأعمال على هذا الجهاز فقط</p>
          </div>
          {confirm ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  clearAll();
                  setConfirm(false);
                  toast('تم حذف كل الأعمال', 'info');
                }}
                className="rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-white"
              >
                تأكيد الحذف
              </button>
              <button type="button" onClick={() => setConfirm(false)} className="rounded-xl bg-surface-3 px-3 py-1.5 text-xs font-bold text-muted">
                إلغاء
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirm(true)}
              disabled={mine.length === 0}
              className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>حذف</span>
            </button>
          )}
        </div>
      </section>

      <footer className="pb-4 text-center text-[11px] leading-relaxed text-faint">
        خطوة جديدة في حياتك malakalking · نسخة تجريبية 1.0
        <br />
        التوليد في هذه النسخة يتم محليًا على جهازك كعرض تجريبي، ولا يرسل وصفك إلى أي خادم.
      </footer>
    </div>
  );
}
