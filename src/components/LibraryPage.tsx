import { useEffect } from 'react';
import { ArrowRight, BookOpen, ExternalLink } from 'lucide-react';
import { useApp } from '../store';

const SPACE = [
  { name: 'الشمس', fact: 'نجم متوسط العمر، قطره حوالي 1.39 مليون كم (109 أضعاف قطر الأرض)، وحرارة سطحه近 5500 درجة. فيها 99.8% من كتلة المجموعة الشمسية.' },
  { name: 'عطارد', fact: 'أصغر الكواكب وأقربها للشمس (58 مليون كم). سنة عنده 88 يوم أرضي، ومفيش له أقمار.' },
  { name: 'الزهرة', fact: 'أسخن كوكب (465°م) بسبب غلافه الكثيف من ثاني أكسيد الكربون، حجمه قريب من الأرض، ويدور في الاتجاه المعاكس لمعظم الكواكب.' },
  { name: 'الأرض', fact: 'قطرها 12,742 كم، و71% من سطحها ماء. القمر الوحيد لها هو القمر.' },
  { name: 'المريخ', fact: 'قطره 6,779 كم، وفيه أعلى جبل في المجموعة الشمسية «أوليمبوس مونس» بارتفاع 22 كم، وله قمران صغيران.' },
  { name: 'المشتري', fact: 'أكبر الكواكب: قطره 139,820 كم، و«البقعة الحمراء العظمى» عاصفة أكبر من الأرض مستمرة من قرون، وله 95 قمرًا معروفًا.' },
  { name: 'زحل', fact: 'مشهور بحلقاته من الجليد والصخور، قطره 116,460 كم، وأكبر أقماره «تيتان» فيه غلاف جوي وبحيرات ميثان.' },
  { name: 'أورانوس', fact: 'يدور على جانبه تقريبًا، لونه أزرق مخضر، وقطره 50,724 كم.' },
  { name: 'نبتون', fact: 'أبعد كوكب، وفيه أسرع رياح في المجموعة الشمسية (حتى 2000 كم/س)، وقطره 49,244 كم.' },
  { name: 'القمر', fact: 'قطره 3,474 كم، ويبعد عن الأرض 384 ألف كم. يلف حولها في 27.3 يوم، ويدور حول نفسه في نفس المدة، فلا نرى منه إلا وجهًا واحدًا.' },
];

const BODIES = [
  { name: 'النجوم', fact: 'كرات غازية ضخمة تنتج الطاقة بالاندماج النووي. لونها يدل على حرارتها: الأزرق أسخن من الأحمر.' },
  { name: 'الكواكب القزمة', fact: 'مثل بلوتو وسيريس: كبيرة بما يكفي لتكون كروية، لكنها لم تنظف مدارها من الأجسام الأخرى.' },
  { name: 'الكويكبات', fact: 'صخور معدنية أغلبها في حزام بين المريخ والمشتري. أكبرها سيريس.' },
  { name: 'المذنبات', fact: 'جليد وغبار؛ عندما تقترب من الشمس يتبخر الجليد ويتكوّن الذيل المضاء.' },
  { name: 'الشهب (النيازك)', fact: 'قطع صغيرة تحترق في الغلاف الجوي للأرض فنراها خطًا مضيئًا. ما يصل للسطح يسمى نيزكًا.' },
  { name: 'المجرات', fact: 'درب التبانة مجرة حلزونية قطرها نحو 100 ألف سنة ضوئية، فيها 100–400 مليار نجم. مجرة أندروميدا تبعد عنا 2.5 مليون سنة ضوئية وتقترب منّا.' },
  { name: 'الثقوب السوداء', fact: 'مناطق تجاذبها شديد لدرجة أن الضوء لا يفلت منها. في مركز درب التبانة ثقب أسود هائل اسمه «القوس A*».' },
  { name: 'السدم', fact: 'سحب غاز وغبار تتكون فيها نجوم جديدة، مثل سديم الجبار (Orion).' },
];

const CRAFT = [
  { name: 'أنواع اللقطات', fact: 'لقطة واسعة ت introduce المكان، متوسطة ت introduce الشخصية، قريبة تنقل المشاعر، وفوق الكتف للحوار.' },
  { name: 'البناء الثلاثي', fact: 'بداية (تعريف وشخصية تريد شيئًا) → صراع (عقبات تتزايد) → ذروة وحل. ده اللي بيخلي الناس تكمل الفيلم.' },
  { name: 'قاعدة 180 درجة', fact: 'ثبّت الكاميرا في ناحية واحدة من محور الحديث بين شخصيتين، عشان اتجاهات النظر تفضل متسقة.' },
  { name: 'الإضاءة ثلاث النقاط', fact: 'ضوء رئيسي + ضوء تعبئة + ضوء خلفي يفصل الشخصية عن الخلفية.' },
  { name: 'الصوت', fact: 'المشاهد بتفضل في الذاكرة بالصوت قبل الصورة: موسيقى هادية للمشاعر، إيقاع سريع للأكشن، وخطوات ورياح تفاصل تدي الواقع.' },
  { name: 'المدة المناسبة', fact: 'الفيديو القصير أقل من دقيقة، الحلقة 10–20 دقيقة، الفيلم 10–30 دقيقة — أطول من كده الزوار بيزهقوا.' },
];

const LINKS = [
  { name: 'NASA — المجموعة الشمسية', url: 'https://science.nasa.gov/solar-system/' },
  { name: 'ESA — علوم الفضاء', url: 'https://www.esa.int/Science_Exploration/Space_Science' },
  { name: 'Wikipedia — Solar System', url: 'https://en.wikipedia.org/wiki/Solar_System' },
  { name: 'Wikipedia — Filmmaking', url: 'https://en.wikipedia.org/wiki/Filmmaking' },
];

const h2 = 'mb-2 text-sm font-extrabold';

/** References for making scenes, and a plain-language review of space and celestial bodies. */
export function LibraryPage() {
  const { setTab } = useApp();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  const card = (x: { name: string; fact: string }) => (
    <li key={x.name} className="rounded-2xl border border-white/8 bg-surface p-3">
      <p className="text-sm font-bold text-emerald-300">{x.name}</p>
      <p className="mt-1 text-xs leading-relaxed text-zinc-300">{x.fact}</p>
    </li>
  );
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-4 sm:px-6">
      <button type="button" onClick={() => setTab('settings')} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-surface px-3.5 py-1.5 text-xs font-bold text-muted transition hover:text-white">
        <ArrowRight className="h-3.5 w-3.5" />
        الإعدادات
      </button>
      <h1 className="mt-3 flex items-center gap-2 text-2xl font-black sm:text-3xl">
        <BookOpen className="h-6 w-6 text-emerald-300" />
        المكتبة والمراجع
      </h1>
      <section className="mt-5">
        <h2 className={h2}>الفضاء الخارجي: الشمس والكواكب والقمر</h2>
        <ul className="grid gap-2 sm:grid-cols-2">{SPACE.map(card)}</ul>
      </section>
      <section className="mt-6">
        <h2 className={h2}>الأجرام السماوية والمجرات</h2>
        <ul className="grid gap-2 sm:grid-cols-2">{BODIES.map(card)}</ul>
      </section>
      <section className="mt-6">
        <h2 className={h2}>مراجع إنتاج مشاهد الفيديو</h2>
        <ul className="grid gap-2 sm:grid-cols-2">{CRAFT.map(card)}</ul>
      </section>
      <section className="mt-6">
        <h2 className={h2}>مصادر خارجية للمزيد</h2>
        <ul className="space-y-1.5">
          {LINKS.map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-surface px-3 py-2 text-sm text-zinc-200 transition hover:border-brand/50">
                {l.name}
                <ExternalLink className="h-4 w-4 text-faint" />
              </a>
            </li>
          ))}
        </ul>
      </section>
      <p className="mt-5 pb-4 text-[11px] leading-relaxed text-faint">المعلومات مختصرة للأفكار والسيناريوهات؛ للأرقام الدقيقة راجع المصادر الخارجية.</p>
    </div>
  );
}
