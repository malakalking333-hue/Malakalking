import de from './de';
import en from './en';
import es from './es';
import fr from './fr';
import tr from './tr';

export type LangCode = 'ar' | 'en' | 'fr' | 'de' | 'es' | 'tr';
export type ForeignLang = Exclude<LangCode, 'ar'>;

/** Arabic is the site's own language; the others are offered to visitors. */
export const LANGS: { code: LangCode; name: string; dir: 'rtl' | 'ltr'; title: string }[] = [
  { code: 'ar', name: 'العربية', dir: 'rtl', title: 'خطوة جديدة في حياتك malakalking' },
  { code: 'en', name: 'English', dir: 'ltr', title: 'A New Step in Your Life – malakalking' },
  { code: 'fr', name: 'Français', dir: 'ltr', title: 'Un nouveau pas dans ta vie – malakalking' },
  { code: 'de', name: 'Deutsch', dir: 'ltr', title: 'Ein neuer Schritt in deinem Leben – malakalking' },
  { code: 'es', name: 'Español', dir: 'ltr', title: 'Un nuevo paso en tu vida – malakalking' },
  { code: 'tr', name: 'Türkçe', dir: 'ltr', title: 'Hayatında yeni bir adım – malakalking' },
];

/**
 * Each dictionary is plain text, one entry per line: `Arabic text|translation`.
 * %d in an entry is filled with the number of the matching pattern below.
 */
function parse(src: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of src.split('\n')) {
    const i = line.indexOf('|');
    if (i < 1) continue;
    const k = line.slice(0, i).trim();
    const v = line.slice(i + 1).trim();
    if (k && v) out[k] = v;
  }
  return out;
}

export const DICTS: Record<ForeignLang, Record<string, string>> = {
  en: parse(en),
  fr: parse(fr),
  de: parse(de),
  es: parse(es),
  tr: parse(tr),
};

/** Texts built with a number: "%d ث" is "4 ث", "منذ %d د" is "منذ 5 د"… */
const PATTERNS: [RegExp, string][] = [
  [/^(\d+) ث$/, '%d ث'],
  [/^منذ (\d+) د$/, 'منذ %d د'],
  [/^منذ (\d+) س$/, 'منذ %d س'],
  [/^منذ (\d+) يوم$/, 'منذ %d يوم'],
];

export function lookup(lang: ForeignLang, key: string): string | undefined {
  const d = DICTS[lang];
  const v = d[key];
  if (v) return v;
  for (const [re, patternKey] of PATTERNS) {
    const m = re.exec(key);
    if (m) {
      const t = d[patternKey];
      if (t) return t.replace('%d', m[1]);
    }
  }
  return undefined;
}
