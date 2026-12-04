import { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, KeyRound, Lock, Mail, Pencil, Phone, RotateCcw, Save, Send, ShieldCheck } from 'lucide-react';
import { useApp } from '../store';
import { useI18n } from '../i18n';
import { LANGS } from '../i18n/dicts';
import { OWNER, telHref } from '../data/owner';
import { checkOwnerPin, clearOwnerPin, hasCustomContacts, hasOwnerPin, listAttempts, ownerContacts, resetOwnerContacts, saveOwnerContacts, setOwnerPin } from '../lib/protect';
import { copyText } from '../lib/helpers';
import { endOwnerSession, startOwnerSession } from '../lib/quota';
import { clearErrors, listErrors } from '../lib/errors';
import { ACTIVITY_NAMES, listActivities } from '../lib/protect';
import { InstallApp } from './InstallApp';

/** Protection measures that are actually switched on in the site. */
const GUARDS = [
  { title: 'علامة مائية على الأعمال المجانية', desc: 'كل فيديو وصورة ينشئها الحساب المجاني يحمل اسم malakalking.' },
  { title: 'زر الفأرة الأيمن معطّل على الوسائط', desc: 'لا يمكن حفظ الصور والفيديوهات من القائمة اليمنى.' },
  { title: 'سحب الوسائط معطّل', desc: 'لا يمكن سحب الصور والفيديوهات من الموقع إلى نافذة أخرى.' },
  { title: 'قفل تسجيل الدخول بعد 5 محاولات خاطئة', desc: 'كلمة سر خاطئة 5 مرات توقف المحاولات لدقيقة كاملة.' },
  { title: 'تسجيل محاولات الدخول', desc: 'كل محاولة دخول ناجحة أو فاشلة تُسجَّل بالوقت والبريد.' },
  { title: 'بيانات المالك مقفلة برمز سري', desc: 'لا تظهر بياناتك إلا بعد إدخال رمز المالك.' },
];

const H2 = 'mb-2.5 text-sm font-extrabold';
const INPUT = 'w-full rounded-2xl border border-white/10 bg-ink-2 px-3.5 py-3 text-sm text-white outline-none transition focus:border-brand/60';
const BTN = 'flex items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-surface-2 py-2.5 text-xs font-bold text-zinc-200 transition hover:border-brand/50 hover:text-white';
const COPY = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-surface-2 text-muted transition hover:text-white';

function Row({ label, value, onCopy }: { label: string; value: string; onCopy?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3.5">
      <span className="shrink-0 text-sm text-muted">{label}</span>
      <span className="flex min-w-0 items-center gap-2">
        <span dir="auto" className="truncate text-sm font-bold">
          {value}
        </span>
        {onCopy && (
          <button type="button" onClick={onCopy} aria-label="نسخ" className={COPY}>
            <Copy className="h-4 w-4" />
          </button>
        )}
      </span>
    </div>
  );
}

/** Settings & Privacy: language, site identity, protection clauses and the owner's data. */
export function SettingsPage() {
  const { setTab, toast } = useApp();
  const { lang, setLang } = useI18n();
  const [hasPin, setHasPin] = useState(() => hasOwnerPin());
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [pinError, setPinError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [emails, setEmails] = useState('');
  const [phones, setPhones] = useState('');

  const contacts = ownerContacts();
  const custom = hasCustomContacts();
  const host = typeof window === 'undefined' ? '' : window.location.hostname;
  const attempts = listAttempts().slice(-8).reverse();
  const [logKey, setLogKey] = useState(0);
  const errors = useMemo(() => listErrors().slice(-6).reverse(), [logKey]);
  const activity = useMemo(() => listActivities().slice(-8).reverse(), [logKey]);

  const copy = async (text: string) => {
    const ok = await copyText(text);
    toast(ok ? 'تم النسخ' : 'تعذر النسخ', ok ? 'ok' : 'error');
  };

  const submitPin = async () => {
    if (busy) return;
    if (!/^\d{4,8}$/.test(pin)) {
      setPinError('الرمز من 4 إلى 8 أرقام');
      return;
    }
    setBusy(true);
    if (hasPin) {
      const r = await checkOwnerPin(pin);
      setBusy(false);
      if (r !== 'ok') {
        setPinError(r === 'locked' ? 'محاولات كثيرة — انتظر دقيقة ثم حاول مجددًا' : 'الرمز غير صحيح');
        setPin('');
        return;
      }
      setOpen(true);
      setPin('');
      setPinError('');
      startOwnerSession();
      return;
    }
    if (pin !== pin2) {
      setPinError('الرمزان غير متطابقين');
      setBusy(false);
      return;
    }
    await setOwnerPin(pin);
    setBusy(false);
    setHasPin(true);
    setOpen(true);
    startOwnerSession();
    setPin('');
    setPin2('');
    setPinError('');
    toast('تم تعيين رمز المالك على هذا الجهاز', 'ok');
  };

  const logText = () =>
    attempts.length
      ? attempts.map((a) => `${new Date(a.at).toLocaleString()} — ${a.ok ? 'دخول ناجح' : 'محاولة فاشلة'} — ${a.email}`).join('\n')
      : 'لا توجد محاولات مسجلة بعد';

  const sendMail = () => {
    const subject = encodeURIComponent('تأكيد محاولات الدخول — خطوة جديدة في حياتك');
    window.location.href = `mailto:${contacts.emails[0]}?cc=${contacts.emails.slice(1).join(',')}&subject=${subject}&body=${encodeURIComponent(logText())}`;
    toast('فُتح تطبيق البريد — اضغط إرسال للتأكيد', 'ok');
  };

  const sendSms = () => {
    window.location.href = `sms:${telHref(contacts.phones[0]).replace('tel:+', '')}?body=${encodeURIComponent(logText())}`;
    toast('فُتح تطبيق الرسائل — اضغط إرسال للتأكيد', 'ok');
  };

  const saveEdit = () => {
    const em = emails.split(/[,،;\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
    const ph = phones.split(/[,،;\s]+/).map((s) => s.replace(/[^\d+]/g, '')).filter(Boolean);
    if (em.length === 0 || em.length > 4 || !em.every((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))) {
      toast('أدخل بريدًا إلكترونيًا صحيحًا على الأقل', 'error');
      return;
    }
    if (ph.length === 0 || ph.length > 4 || !ph.every((p) => /^\+?\d{8,15}$/.test(p))) {
      toast('أدخل رقم هاتف صحيحًا على الأقل', 'error');
      return;
    }
    saveOwnerContacts({ emails: em, phones: ph });
    setEditing(false);
    toast('تم الحفظ على هذا الجهاز', 'ok');
  };

  const pinField = (value: string, set: (v: string) => void, placeholder: string) => (
    <input
      type="password"
      inputMode="numeric"
      autoComplete="off"
      dir="ltr"
      maxLength={8}
      value={value}
      onChange={(e) => {
        set(e.target.value.replace(/\D/g, ''));
        setPinError('');
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') void submitPin();
      }}
      placeholder={placeholder}
      aria-label={placeholder}
      className={`${INPUT} text-center text-lg tracking-[0.4em]`}
    />
  );

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-4 sm:px-6">
      <button type="button" onClick={() => setTab('account')} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-surface px-3.5 py-1.5 text-xs font-bold text-muted transition hover:text-white">
        <ArrowRight className="h-3.5 w-3.5" />
        <span>حسابي</span>
      </button>
      <h1 className="mt-3 text-2xl font-black sm:text-3xl">الإعدادات والخصوصية</h1>

      <section className="mt-5">
        <h2 className={H2}>اللغة</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {LANGS.map((l) => {
            const active = l.code === lang;
            return (
              <button
                key={l.code}
                type="button"
                aria-pressed={active}
                onClick={() => setLang(l.code)}
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-sm font-bold transition ${
                  active ? 'border-brand bg-brand/12 text-white' : 'border-white/8 bg-surface text-muted hover:text-white'
                }`}
              >
                <span dir="ltr" className="text-[11px] font-extrabold text-faint">
                  {l.code.toUpperCase()}
                </span>
                <span className="flex-1 text-start">{l.name}</span>
                {active && <Check className="h-4 w-4 text-purple-300" />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-6">
        <h2 className={H2}>الموقع</h2>
        <div className="divide-y divide-white/6 overflow-hidden rounded-3xl border border-white/8 bg-surface">
          <Row label="اسم الموقع" value={OWNER.siteName} />
          <Row label="عنوان الموقع" value={host || 'يُحدَّد عند النشر'} onCopy={() => void copy(window.location.href)} />
          <p className="px-4 py-3.5 text-xs leading-relaxed text-muted">
            <span>جميع الحقوق محفوظة</span> © 2026 <span dir="ltr">malakalking</span> — <span>نسخ الموقع أو محتواه دون إذن ممنوع.</span>
          </p>
        </div>
      </section>

      <section className="mt-6">
        <h2 className={H2}>حماية الموقع</h2>
        <ul className="space-y-2">
          {GUARDS.map((g) => (
            <li key={g.title} className="flex items-start gap-3 rounded-2xl border border-white/8 bg-surface p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">{g.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{g.desc}</p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">مفعّلة</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 rounded-3xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-100">
          <p className="font-bold">تنبيه المالك عند كل محاولة دخول</p>
          <p className="mt-1">الموقع يعمل بدون خادم، لذلك لا تُرسل رسائل تلقائية. افتح «بيانات المالك» ثم أرسل سجل محاولات هذا الجهاز لنفسك بضغطة واحدة بالبريد أو برسالة نصية.</p>
        </div>
      </section>

      <section className="mt-6">
        <h2 className={H2}>بيانات المالك</h2>
        {!open ? (
          <div className="rounded-3xl border border-white/8 bg-surface p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand/15 text-purple-300">
                <Lock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold">{hasPin ? 'بيانات المالك مقفلة' : 'عيّن رمز المالك أولًا'}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{hasPin ? 'أدخل الرمز لعرض بياناتك وتعديلها.' : 'الرمز يُحفظ على هذا الجهاز ويحمي البيانات من المتصفح.'}</p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-muted">رمز المالك</span>
                {pinField(pin, setPin, hasPin ? '••••' : '4 إلى 8 أرقام')}
              </label>
              {!hasPin && (
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-muted">تأكيد الرمز</span>
                  {pinField(pin2, setPin2, 'أعد كتابة الرمز')}
                </label>
              )}
            </div>
            {pinError && (
              <p role="alert" className="mt-2 text-xs font-semibold text-rose-400">
                {pinError}
              </p>
            )}
            <button type="button" onClick={() => void submitPin()} disabled={busy} className="bg-brand shadow-brand mt-3 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold text-white transition hover:brightness-110 disabled:opacity-60 sm:w-auto sm:px-6">
              <KeyRound className="h-4 w-4" />
              <span>{hasPin ? 'فتح' : 'تعيين الرمز'}</span>
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-emerald-500/25 bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/6 p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                  <KeyRound className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold">
                    المالك: <span dir="ltr">{OWNER.name}</span>
                  </p>
                  <p className="text-xs text-muted">مفتوح على هذا الجهاز</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setEditing(false);
                  endOwnerSession();
                }}
                className="flex items-center gap-1.5 rounded-xl bg-surface-2 px-3 py-1.5 text-xs font-bold text-muted transition hover:text-white"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>قفل</span>
              </button>
            </div>

            {editing ? (
              <div className="space-y-3 p-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-muted">البريد الإلكتروني (افصل بينها بفاصلة)</span>
                  <input dir="ltr" type="text" value={emails} onChange={(e) => setEmails(e.target.value)} className={INPUT} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-muted">رقم الهاتف (افصل بينها بفاصلة)</span>
                  <input dir="ltr" type="tel" value={phones} onChange={(e) => setPhones(e.target.value)} className={INPUT} />
                </label>
                <div className="flex gap-2">
                  <button type="button" onClick={saveEdit} className="bg-brand flex flex-1 items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-extrabold text-white transition hover:brightness-110">
                    <Save className="h-4 w-4" />
                    <span>حفظ</span>
                  </button>
                  <button type="button" onClick={() => setEditing(false)} className={`${BTN} px-5`}>
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 p-4">
                {contacts.emails.map((e) => (
                  <div key={e} className="flex items-center gap-2">
                    <a href={`mailto:${e}`} className={`${BTN} min-w-0 flex-1 justify-start px-3.5 py-3 text-sm`}>
                      <Mail className="h-4 w-4 shrink-0 text-purple-300" />
                      <span dir="ltr" className="truncate">
                        {e}
                      </span>
                    </a>
                    <button type="button" onClick={() => void copy(e)} aria-label="نسخ" className={COPY}>
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {contacts.phones.map((p) => (
                  <div key={p} className="flex items-center gap-2">
                    <a href={telHref(p)} className={`${BTN} min-w-0 flex-1 justify-start px-3.5 py-3 text-sm`}>
                      <Phone className="h-4 w-4 shrink-0 text-emerald-300" />
                      <span dir="ltr" className="truncate">
                        {p}
                      </span>
                    </a>
                    <button type="button" onClick={() => void copy(p)} aria-label="نسخ" className={COPY}>
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEmails(contacts.emails.join(', '));
                      setPhones(contacts.phones.join(', '));
                      setEditing(true);
                    }}
                    className={BTN}
                  >
                    <Pencil className="h-4 w-4" />
                    <span>تعديل البيانات</span>
                  </button>
                  {custom && (
                    <button
                      type="button"
                      onClick={() => {
                        resetOwnerContacts();
                        toast('تمت استعادة البيانات الأصلية', 'ok');
                      }}
                      className={BTN}
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>استعادة الأصل</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={sendMail} className={BTN}>
                    <Send className="h-4 w-4" />
                    <span>إرسال السجل بالبريد</span>
                  </button>
                  <button type="button" onClick={sendSms} className={BTN}>
                    <Send className="h-4 w-4" />
                    <span>إرسال السجل برسالة</span>
                  </button>
                </div>
              </div>
            )}

            <div className="border-t border-white/6 p-4">
              <p className="text-sm font-bold">آخر محاولات الدخول على هذا الجهاز</p>
              {attempts.length === 0 ? (
                <p className="mt-2 text-xs text-faint">لا توجد محاولات مسجلة بعد</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {attempts.map((a, i) => (
                    <li key={`${a.at}-${i}`} className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2 text-xs">
                      <span dir="ltr" className="min-w-0 truncate">
                        {a.email}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-faint">{new Date(a.at).toLocaleString()}</span>
                        <span className={`rounded-full px-2 py-0.5 font-bold ${a.ok ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>{a.ok ? 'ناجح' : 'فاشل'}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-white/6 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold">سجل النشاط على هذا الجهاز</p>
              </div>
              {activity.length === 0 ? (
                <p className="mt-2 text-xs text-faint">لا يوجد نشاط مسجّل بعد</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {activity.map((a, i) => (
                    <li key={`${a.at}-${i}`} className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2 text-xs">
                      <span className="min-w-0 truncate">
                        <span className="font-bold">{ACTIVITY_NAMES[a.kind] ?? a.kind}</span>
                        {a.detail ? <span className="text-muted"> · {a.detail}</span> : null}
                      </span>
                      <span className="shrink-0 text-faint">{new Date(a.at).toLocaleString()} · {Math.floor(a.session / 60)} د</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-white/6 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold">سجل الأخطاء على هذا الجهاز</p>
                <button type="button" onClick={() => { clearErrors(); setLogKey((k) => k + 1); }} className="text-[11px] font-bold text-rose-300 underline underline-offset-2">
                  مسح
                </button>
              </div>
              {errors.length === 0 ? (
                <p className="mt-2 text-xs text-faint">لا توجد أخطاء مسجلة</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {errors.map((e, i) => (
                    <li key={`${e.at}-${i}`} className="rounded-xl bg-surface-2 px-3 py-2 text-xs">
                      <span className="block truncate" dir="ltr">{e.message}</span>
                      <span className="text-faint">{new Date(e.at).toLocaleString()} · {e.where || 'script'}{e.count > 1 ? ` · ×${e.count}` : ''}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/6 p-4">
              <p className="text-[11px] leading-relaxed text-faint">التغييرات تُحفظ على هذا المتصفح فقط. لتغييرها لكل الزوار عدّل ملف المشروع src/data/owner.ts.</p>
              {hasPin && (
                <button
                  type="button"
                  onClick={() => {
                    clearOwnerPin();
                    endOwnerSession();
                    setHasPin(false);
                    setOpen(false);
                    setEditing(false);
                    toast('تمت إزالة رمز المالك', 'info');
                  }}
                  className="text-[11px] font-bold text-rose-300 underline underline-offset-2"
                >
                  إزالة الرمز
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="mt-6">
        <h2 className={H2}>تطبيق الموبايل</h2>
        <InstallApp />
      </section>

      <section className="mt-6">
        <h2 className={H2}>الخصوصية</h2>
        <ul className="space-y-2 rounded-3xl border border-white/8 bg-surface p-4 text-xs leading-relaxed text-muted">
          <li>الحسابات والأعمال والإعدادات تُحفظ داخل متصفحك فقط، ولا تُرسل إلى أي خادم.</li>
          <li>وصف الفيديو يُعالَج على جهازك.</li>
          <li>لأي طلب يتعلق ببياناتك استخدم بيانات التواصل في «بيانات المالك».</li>
        </ul>
      </section>
    </div>
  );
}
