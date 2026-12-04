import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { LANGS, lookup, type LangCode } from './dicts';

/**
 * Visitor language. The site is written in Arabic; every other language is applied by
 * swapping the Arabic texts the app renders for their translations (see ./dicts.ts),
 * so the whole interface switches instantly without a reload.
 */
const KEY = 'ai-arena:lang';
const ATTRS = ['placeholder', 'title'];
const AR = /[\u0600-\u06FF]/;

interface State {
  /** Arabic text written by the app. */
  src: string;
  /** What is currently in the DOM for it. */
  written: string;
}
interface Ctx {
  lang: LangCode;
  setLang: (l: LangCode) => void;
}

const I18n = createContext<Ctx>({ lang: 'ar', setLang: () => {} });
export const useI18n = () => useContext(I18n);

function read(): LangCode {
  try {
    const v = localStorage.getItem(KEY);
    if (v && LANGS.some((l) => l.code === v)) return v as LangCode;
  } catch {
    /* storage unavailable */
  }
  return 'ar';
}

const textState = new WeakMap<Text, State>();
const attrState = new WeakMap<Element, Record<string, State>>();

/** Replace the trimmed key inside `src`, keeping any leading/trailing spaces. */
function fit(src: string, key: string, out: string): string {
  const i = src.indexOf(key);
  return i < 0 ? out : src.slice(0, i) + out + src.slice(i + key.length);
}

/**
 * Find the Arabic source of a DOM value. The app always writes Arabic, so Arabic text is
 * always the newest source; a non-Arabic value is only ours when it is exactly what we
 * wrote last. Anything else (numbers, visitor content) is left alone.
 */
function resolve(raw: string, st: State | undefined): string | null {
  if (AR.test(raw)) return raw;
  if (st && raw === st.written) return st.src;
  return null;
}

function translateText(node: Text, lang: LangCode): void {
  const parent = node.parentElement;
  if (!parent || parent.closest('script, style, noscript')) return;
  const raw = node.nodeValue ?? '';
  const st = textState.get(node);
  if (!st && !AR.test(raw)) return;
  const src = resolve(raw, st);
  if (src === null) {
    textState.delete(node);
    return;
  }
  const key = src.trim();
  const out = lang === 'ar' ? undefined : lookup(lang, key);
  const next = out ? fit(src, key, out) : src;
  if (out) textState.set(node, { src, written: next });
  else textState.delete(node);
  if (next !== raw) node.nodeValue = next;
}

function translateAttr(el: Element, name: string, lang: LangCode): void {
  if (el.closest('script, style, noscript')) return;
  const raw = el.getAttribute(name);
  if (raw === null) return;
  const all = attrState.get(el);
  const st = all?.[name];
  if (!st && !AR.test(raw)) return;
  const src = resolve(raw, st);
  const rest = { ...(all ?? {}) };
  if (src === null) {
    delete rest[name];
    attrState.set(el, rest);
    return;
  }
  const key = src.trim();
  const out = lang === 'ar' ? undefined : lookup(lang, key);
  const next = out ? fit(src, key, out) : src;
  if (out) rest[name] = { src, written: next };
  else delete rest[name];
  attrState.set(el, rest);
  if (next !== raw) el.setAttribute(name, next);
}

function apply(root: Node, lang: LangCode): void {
  if (root.nodeType === Node.ELEMENT_NODE) for (const a of ATTRS) if ((root as Element).hasAttribute(a)) translateAttr(root as Element, a, lang);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n = walker.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) translateText(n as Text, lang);
    else for (const a of ATTRS) if ((n as Element).hasAttribute(a)) translateAttr(n as Element, a, lang);
    n = walker.nextNode();
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(read);

  useEffect(() => {
    const def = LANGS.find((l) => l.code === lang) ?? LANGS[0];
    const root = document.documentElement;
    root.lang = def.code;
    root.dir = def.dir;
    document.title = def.title;

    apply(document.body, lang);
    const mo = new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === 'characterData') translateText(m.target as Text, lang);
        else if (m.type === 'attributes') translateAttr(m.target as Element, m.attributeName as string, lang);
        else
          for (const n of Array.from(m.addedNodes)) {
            if (n.nodeType === Node.TEXT_NODE) translateText(n as Text, lang);
            else if (n.nodeType === Node.ELEMENT_NODE) apply(n, lang);
          }
      }
    });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => mo.disconnect();
  }, [lang]);

  const setLang = (l: LangCode) => {
    setLangState(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* storage unavailable */
    }
  };

  return <I18n.Provider value={{ lang, setLang }}>{children}</I18n.Provider>;
}
