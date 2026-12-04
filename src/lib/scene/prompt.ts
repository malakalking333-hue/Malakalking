import { hashString } from './util';
import type { ActionId, SceneConfig, StyleId, Subject, SubjectId, TerrainId, TimeId, WeatherId } from './types';

const AR = /[\u0621-\u064A]/;

/** Strip tashkeel and unify letter forms so keyword matching is forgiving. */
export function normalizeAr(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
}

/**
 * Whole-word match that tolerates the common Arabic prefixes (ال، و، ف، ب، ل، ك).
 * Prevents false positives such as "نار" inside "منارة".
 */
export function hasWord(n: string, w: string): boolean {
  if (!w) return false;
  let i = n.indexOf(w);
  while (i !== -1) {
    const before = n.slice(Math.max(0, i - 2), i);
    const after = n[i + w.length] ?? '';
    const okBefore = i === 0 || !AR.test(n[i - 1]) || /(^|[^ء-ي])(ال|و|ف|ب|ل|ك)$/.test(before);
    const okAfter = !after || !AR.test(after);
    if (okBefore && okAfter) return true;
    i = n.indexOf(w, i + 1);
  }
  return false;
}

type Rule<T extends string> = [T, string, string];

// Words are written in normalized form (ة→ه, ى→ي, أ→ا). Use "_" for multi-word phrases.
const TERRAIN_RULES: Rule<TerrainId>[] = [
  ['room', 'بيت', 'غرفه اوضه حجره صالون مطبخ شقه داخل_البيت البيت بيت'],
  ['school', 'مدرسة', 'مدرسه فصل ملعب_مدرسه مدرسات جامعه'],
  ['street', 'شارع', 'شارع شوارع طريق كوبري'],
  ['village', 'قرية على النيل', 'سوهاج اخميم جرجا قنا اقصر اسوان منيا دمياط رشيد نيل نهر ترعه قريه قرى ريف نخيل نخل قصب فلاح مسجد سطح_بيت منزل فيلا قصر'],
  ['city', 'مدينة', 'مدينه مدن ناطحات ابراج عمارات تايمز دبي الرياض جده الكويت الدوحه مسقط بغداد بيروت عمان نيوم مستقبل مستقبلي سايبر سايبربانك نيون طوكيو نيويورك باريس لندن القاهره الاسكندريه شبرا معادي زمالك city'],
  ['desert', 'صحراء', 'صحراء رمل رمال كثبان كثيب واحه واحات اهرامات هرم فراعنه فرعون جيزه desert'],
  ['sea', 'بحر', 'بحر شاطئ شواطئ موج ساحل محيط جزيره جزر غوص كورنيش ميناء مرسى sea ocean beach'],
  ['forest', 'غابة', 'غابه غابات اشجار شجر شجره صنوبر تخييم مخيم forest'],
  ['space', 'فضاء', 'فضاء كوكب كواكب مجره صاروخ زحل المريخ نيزك مذنب قمر_صناعي سطح_القمر الارض space'],
  ['mountains', 'جبال', 'جبل جبال قمه قمم تلال هضاب وادي واد جسر كوبري صخور كهف mountain mountains'],
  ['hills', 'حقول', 'حقل حقول زهور زهره ورد ورود قمح مزرعه بستان عشب مراعي سهول'],
];

const TIME_RULES: Rule<TimeId>[] = [
  ['sunset', 'غروب', 'غروب غروبيه مغيب تغرب عصر عصريه sunset'],
  ['dawn', 'شروق', 'فجر شروق صباح صباحيه بكره الصبح sunrise dawn'],
  ['day', 'نهار', 'نهار نهاريه ظهر ظهيره يوم مشمس صيف صيفي صيفيه day'],
  ['dusk', 'غسق', 'غسق الغروب_الازرق'],
  ['night', 'ليل', 'ليل ليلي ليليه ليله نجوم نجمه قمر هلال مساء مسائي مسائيه منتصف night'],
];

const WEATHER_RULES: Rule<WeatherId>[] = [
  ['rain', 'مطر', 'مطر امطار ممطر ممطره ماطر ماطره عاصفه عاصف برق رعد rain'],
  ['snow', 'ثلج', 'ثلج ثلوج مثلج مثلجه ثلجي ثلجيه snow'],
  ['cloudy', 'غيوم', 'ضباب ضبابي ضبابيه غيم غيوم غائم غائمه سحاب سحب fog'],
];

const PERSON_WORDS =
  'ولد اولاد بنت بنات رجل رجال امراه نساء شخص اشخاص انسان بشر شاب شباب فتاه فتايات طفل اطفال عائله اسره صديق اصدقاء صديقه حبيب حبيبه حبيبين زوج زوجان زوجين عروس عريس فلاح جد جده اب ام اخ اخت مسافر سائح راكب متسابق لاعب محقق';

const ACTION_RULES: Rule<ActionId>[] = [
  ['run', 'يركض', 'يجري تجري جري يركض تركض ركض عداء يهرول يركضون'],
  ['dance', 'يرقص', 'يرقص ترقص رقص راقص راقصه يرقصون'],
  ['stand', 'واقف', 'واقف يقف تقف وقف واقفه'],
  ['sit', 'جالس', 'جالس جالسه قاعد قاعده جلسه يجلس تجلس'],
  ['walk', 'ماشي', 'ماشي ماشيه يمشي تمشي مشي يسير تسير سير متجول يتجول يتجولون'],
];

const ANIMAL_RULES: Rule<'cat' | 'dog' | 'horse' | 'camel'>[] = [
  ['cat', 'قطة', 'قطه قطط قط cat kitty'],
  ['dog', 'كلب', 'كلب كلاب جرو dog'],
  ['horse', 'حصان', 'حصان خيل فرس خيول مهر horse'],
  ['camel', 'جمل', 'جمل جمال ابل ناقه camel'],
];

const THING_RULES: Rule<SubjectId>[] = [
  ['car', 'سيارة', 'سياره سيارات عربيه مركبه تاكسي اوتوبيس باص شاحنه car'],
  ['boat', 'قارب', 'قارب سفينه فلوكه مركب يخت صيد boat ship'],
  ['plane', 'طائرة', 'طائره طائرات طيران plane'],
  ['balloon', 'منطاد', 'منطاد بالون'],
  ['birds', 'طيور', 'عصافير عصفور حمام حمامه طيور طير نسر صقر غراب birds'],
  ['rocket', 'صاروخ', 'صاروخ rocket'],
  ['lanterns', 'فوانيس', 'فوانيس فانوس رمضان'],
  ['fire', 'نار', 'نار نيران شمعه شموع جمر'],
  ['robot', 'روبوت', 'روبوت روبوتات'],
];

const EXTRA_RULES: [string, string, string][] = [
  ['stars', 'نجوم', 'نجوم نجمه'],
  ['moon', 'قمر', 'قمر بدر moon'],
  ['crescent', 'هلال', 'هلال'],
  ['rays', 'أشعة', 'اشعه اشعة'],
  ['sun', 'شمس', 'شمس sun'],
  ['shooting', 'شهاب', 'شهاب شهب'],
  ['rainbow', 'قوس قزح', 'قوس_قزح'],
  ['aurora', 'شفق قطبي', 'شفق_قطبي اورورا'],
  ['neon', 'نيون', 'نيون neon'],
  ['palms', 'نخيل', 'نخيل نخل'],
  ['pyramids', 'أهرامات', 'اهرامات هرم'],
  ['tower', 'برج', 'برج'],
  ['flowers', 'زهور', 'زهور زهره ورد ورود'],
  ['fireflies', 'يراعات', 'يرعات يراعه حشرات_مضيئه'],
  ['petals', 'بتلات', 'بتلات بتله'],
  ['skyscrapers', 'ناطحات', 'ناطحات دبي نيويورك طوكيو ابراج'],
  ['saturn', 'زحل', 'زحل'],
  ['planet', 'كوكب', 'كوكب كواكب'],
  ['milkyway', 'مجرة', 'مجره'],
];

const DEFAULT_TERRAINS: TerrainId[] = ['mountains', 'mountains', 'hills', 'sea', 'desert', 'city', 'village'];

const DEFAULT_TIME: Record<TerrainId, TimeId> = {
  mountains: 'sunset',
  hills: 'day',
  sea: 'sunset',
  desert: 'sunset',
  city: 'night',
  village: 'sunset',
  forest: 'dawn',
  space: 'night',
  room: 'day',
  school: 'day',
  street: 'day',
};

const ACTION_LABEL: Record<ActionId, string> = {
  walk: 'ماشي',
  run: 'يركض',
  dance: 'يرقص',
  stand: 'واقف',
  sit: 'جالس',
};

/** English words a visitor may type, mapped to the Arabic keywords the rules above use. */
const EN: Record<string, string> = {
  boy: 'ولد', boys: 'اولاد', girl: 'بنت', girls: 'بنات', man: 'رجل', men: 'رجال', woman: 'امراه', women: 'نساء', person: 'شخص', people: 'اشخاص',
  child: 'طفل', kid: 'طفل', kids: 'اطفال', guy: 'شاب', couple: 'زوجان', detective: 'محقق', astronaut: 'رائد فضاء',
  walk: 'ماشي', walks: 'ماشي', walking: 'ماشي', run: 'يجري', runs: 'يجري', running: 'يجري', dance: 'يرقص', dances: 'يرقص', dancing: 'يرقص',
  stand: 'واقف', stands: 'واقف', standing: 'واقف', sit: 'جالس', sits: 'جالس', sitting: 'جالس',
  village: 'قريه', river: 'نهر', nile: 'نيل', beach: 'شاطئ', waves: 'موج', island: 'جزيره', coast: 'ساحل', dunes: 'كثبان', pyramids: 'اهرامات',
  trees: 'اشجار', field: 'حقل', fields: 'حقول', flowers: 'زهور', mountain: 'جبل', mountains: 'جبال', valley: 'وادي', hills: 'تلال',
  city: 'مدينه', street: 'شارع', streets: 'شارع', town: 'مدينه', futuristic: 'مستقبلي', cyberpunk: 'سايبربانك',
  planet: 'كوكب', planets: 'كواكب', galaxy: 'مجره', mars: 'المريخ', saturn: 'زحل',
  sunset: 'غروب', sunrise: 'شروق', dawn: 'شروق', morning: 'صباح', night: 'ليل', midnight: 'منتصف', evening: 'مساء', day: 'نهار', noon: 'ظهر',
  rain: 'مطر', rainy: 'مطر', snow: 'ثلج', snowy: 'ثلج', fog: 'ضباب', foggy: 'ضباب', mist: 'ضباب', clouds: 'غيوم', cloudy: 'غيوم',
  storm: 'عاصفه', stormy: 'عاصفه', lightning: 'برق', thunder: 'رعد',
  stars: 'نجوم', moon: 'قمر', crescent: 'هلال', sun: 'شمس', rays: 'اشعه', meteor: 'شهاب', shooting: 'شهاب', rainbow: 'قوس قزح', aurora: 'شفق قطبي', neon: 'نيون',
  palms: 'نخيل', palm: 'نخل', tower: 'برج', skyscrapers: 'ناطحات', lanterns: 'فوانيس', fireflies: 'يراعات', fire: 'نار', campfire: 'نار',
  cat: 'قطة', kitten: 'قطة', dog: 'كلب', puppy: 'كلب', horse: 'حصان', camel: 'جمل', car: 'سياره', taxi: 'سياره',
  boat: 'قارب', ship: 'سفينه', plane: 'طائره', airplane: 'طائره', balloon: 'منطاد', birds: 'عصافير', rocket: 'صاروخ',
  roof: 'سطح', rooftop: 'سطح', house: 'بيت', sea: 'بحر', ocean: 'محيط', desert: 'صحراء', forest: 'غابه', space: 'فضاء',
};

function englishToArabic(text: string): string {
  return text.replace(/[A-Za-z]+/g, (w) => EN[w.toLowerCase()] ?? w);
}

/** Turn a free-text prompt into a renderable scene description. */
export function parsePrompt(prompt: string, style: StyleId, seed = 0): SceneConfig {
  const n = normalizeAr(englishToArabic(prompt));
  // Keywords are normalized the same way as the prompt, so the lists above can be written naturally.
  const hit = (words: string) => words.split(' ').some((w) => hasWord(n, normalizeAr(w.replace(/_/g, ' '))));
  const extras: Record<string, boolean> = {};
  const tags: string[] = [];
  const mark = (k: string, label?: string) => {
    if (extras[k]) return;
    extras[k] = true;
    if (label) tags.push(label);
  };

  // Extras first: some of them refine the terrain (e.g. "قمر صناعي" is not a moon).
  for (const [key, label, words] of EXTRA_RULES) {
    if (!hit(words)) continue;
    if (key === 'moon' && n.includes('قمر صناعي')) continue;
    mark(key, label);
  }

  let terrain: TerrainId | null = null;
  for (const [id, label, words] of TERRAIN_RULES) {
    if (hit(words)) {
      terrain = id;
      tags.push(label);
      break;
    }
  }
  if (!terrain) terrain = DEFAULT_TERRAINS[hashString(n || 'arena') % DEFAULT_TERRAINS.length];
  if (terrain === 'desert' && extras.pyramids) terrain = 'desert';

  let time: TimeId | null = null;
  if (extras.aurora) time = 'night';
  for (const [id, label, words] of TIME_RULES) {
    if (hit(words)) {
      time = id;
      tags.push(label);
      break;
    }
  }
  if (!time) time = DEFAULT_TIME[terrain];
  if (terrain === 'space') time = 'night';

  let weather: WeatherId = 'clear';
  for (const [id, label, words] of WEATHER_RULES) {
    if (hit(words)) {
      weather = id;
      tags.push(label);
      break;
    }
  }

  let action: ActionId = 'walk';
  for (const [id, , words] of ACTION_RULES) if (hit(words)) action = id;

  const subjects: Subject[] = [];
  if (hit(PERSON_WORDS) || hit('رائد_فضاء')) {
    subjects.push({ id: 'person', action, child: hit('ولد اولاد طفل اطفال') });
    tags.push(`${hit('ولد اولاد طفل اطفال') ? 'ولد' : 'شخص'} ${ACTION_LABEL[action]}`);
  }
  for (const [id, label, words] of ANIMAL_RULES) {
    if (!hit(words)) continue;
    const sit = action === 'sit' || (id === 'cat' && hit('سطح'));
    subjects.push({ id, action: sit ? 'sit' : action === 'stand' ? 'stand' : 'walk' });
    tags.push(sit ? `${label} جالسة` : label);
  }
  for (const [id, label, words] of THING_RULES) {
    if (!hit(words)) continue;
    // "طائرة ورقية" is a kite, not a plane
    if (id === 'plane' && hit('طائره_ورقيه')) continue;
    subjects.push({ id, action: 'walk' });
    tags.push(label);
  }

  // A few elements only make sense in some terrains.
  if (terrain === 'space') {
    for (const s of subjects) if (s.id === 'boat' || s.id === 'car') subjects.splice(subjects.indexOf(s), 1);
  }

  return { seed: seed >>> 0, style, terrain, time, weather, subjects, extras, tags };
}
