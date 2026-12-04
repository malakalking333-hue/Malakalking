import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import type { AspectRatio, Quality } from './lib/generate';
import type { StyleId } from './lib/scene/types';
import type { Creation, GalleryItem, GenerationRequest, MediaItem, SectionId, TabId, CategoryId } from './types';
import { login as authLogin, logout as authLogout, loadSession, register as authRegister } from './lib/auth';
import { clearCreations, deleteCreation, listCreations, loadPrefs, saveCreation, savePrefs, type Prefs } from './lib/storage';

interface ViewerItem extends MediaItem {}
type ToastKind = 'ok' | 'error' | 'info';
interface ToastItem { id: number; text: string; kind: ToastKind }
interface Draft { section: SectionId; prompt: string; style: StyleId }
interface StudioState { open: boolean; idea: string; auto: boolean }

interface Store {
  user: { email: string; name: string } | null;
  tab: TabId; setTab: (tab: TabId) => void;
  category: CategoryId; setCategory: (category: CategoryId) => void;
  mine: MediaItem[];
  saved: string[];
  vip: boolean; setVip: (value: boolean) => void;
  vipOpen: boolean; setVipOpen: (value: boolean) => void;
  name: string; setName: (value: string) => void;
  quality: Quality; setQuality: (value: Quality) => void;
  ratio: AspectRatio; setRatio: (value: AspectRatio) => void;
  duration: number; setDuration: (value: number) => void;
  autoplay: boolean; setAutoplay: (value: boolean) => void;
  adult: boolean; setAdult: (value: boolean) => void;
  prompt: string; setPrompt: (value: string) => void;
  style: StyleId; setStyle: (value: StyleId) => void;
  kind: 'image' | 'video'; setKind: (value: 'image' | 'video') => void;
  section: SectionId | null; openSection: (id: SectionId) => void; closeSection: () => void;
  studio: StudioState; openStudio: (idea: string, style?: StyleId, open?: boolean) => void; closeStudio: () => void;
  gen: (GenerationRequest & { quality: Quality }) | null; startGen: (request: GenerationRequest) => void; closeGen: () => void;
  viewer: ViewerItem | null; openViewer: (item: MediaItem | null) => void;
  openDraft: (draft: Draft) => void;
  addCreation: (creation: Creation) => void; removeCreation: (id: string) => void; clearAll: () => void;
  toggleSaved: (id: string) => void; usePrompt: (prompt: string) => void;
  login: (email: string, password: string) => Promise<string | null>; register: (email: string, password: string) => Promise<string | null>; logout: () => void;
  toast: (text: string, kind?: ToastKind) => void; toasts: ToastItem[];
  focusComposer: () => void; composerRef: MutableRefObject<HTMLTextAreaElement | null>;
}

const StoreContext = createContext<Store | null>(null);
const DEFAULT_PREFS: Prefs = { vip: false, saved: [], name: 'زائر', autoplay: true, quality: '720p', adult: false };

export function galleryToMedia(item: GalleryItem): MediaItem {
  return { ...item };
}

function creationToMedia(c: Creation): MediaItem {
  return {
    id: c.id, type: c.kind, title: c.prompt, prompt: c.prompt,
    categories: [], author: c.owner ?? 'أنت', duration: c.duration,
    src: URL.createObjectURL(c.blob), poster: c.poster, posterLg: c.poster, mine: c,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(() => loadSession());
  const [tab, setTabState] = useState<TabId>('home');
  const [category, setCategory] = useState<CategoryId>('all');
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [creations, setCreations] = useState<Creation[]>([]);
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<StyleId>('cinematic');
  const [kind, setKind] = useState<'image' | 'video'>('video');
  const [section, setSection] = useState<SectionId | null>(null);
  const [studio, setStudio] = useState<StudioState>({ open: false, idea: '', auto: false });
  const [gen, setGen] = useState<(GenerationRequest & { quality: Quality }) | null>(null);
  const [viewer, setViewer] = useState<ViewerItem | null>(null);
  const [vipOpen, setVipOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastId = useRef(0);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!user) {
      setPrefs(DEFAULT_PREFS);
      setCreations([]);
      return;
    }
    setPrefs(loadPrefs(user.email));
    void listCreations(user.email).then(setCreations);
  }, [user?.email]);

  useEffect(() => {
    if (user) savePrefs(user.email, prefs);
  }, [user?.email, prefs]);

  const updatePref = useCallback(<K extends keyof Prefs>(key: K, value: Prefs[K]) => {
    setPrefs((current) => ({ ...current, [key]: value }));
  }, []);

  const setTab = useCallback((next: TabId) => { setTabState(next); setSection(null); }, []);
  const toast = useCallback((text: string, kind: ToastKind = 'info') => {
    const id = ++toastId.current;
    setToasts((items) => [...items, { id, text, kind }]);
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 3600);
  }, []);
  const addCreation = useCallback((creation: Creation) => {
    setCreations((items) => [creation, ...items.filter((item) => item.id !== creation.id)]);
    void saveCreation(creation);
  }, []);
  const removeCreation = useCallback((id: string) => {
    setCreations((items) => items.filter((item) => item.id !== id));
    void deleteCreation(id);
  }, []);
  const clearAll = useCallback(() => {
    setCreations([]);
    if (user) void clearCreations(user.email);
  }, [user]);
  const setVip = useCallback((value: boolean) => updatePref('vip', value), [updatePref]);
  const setName = useCallback((value: string) => {
    setPrefs((current) => ({ ...current, name: value }));
    setUser((current) => current ? { ...current, name: value } : current);
  }, []);
  const setQuality = useCallback((value: Quality) => updatePref('quality', value), [updatePref]);
  const setAutoplay = useCallback((value: boolean) => updatePref('autoplay', value), [updatePref]);
  const setAdult = useCallback((value: boolean) => updatePref('adult', value), [updatePref]);
  const setDuration = useCallback((value: number) => { setGen((current) => current ? { ...current, duration: value } : current); }, []);
  const setRatio = useCallback((_value: AspectRatio) => { /* current layout ratio is selected per generation */ }, []);
  const openStudio = useCallback((idea: string, nextStyle?: StyleId, open = true) => {
    setPrompt(idea);
    if (nextStyle) setStyle(nextStyle);
    setStudio({ open, idea, auto: open });
  }, []);
  const closeStudio = useCallback(() => setStudio((current) => ({ ...current, open: false, auto: false })), []);
  const startGen = useCallback((request: GenerationRequest) => {
    setKind(request.kind);
    setGen({ ...request, quality: request.quality ?? prefs.quality });
  }, [prefs.quality]);
  const closeGen = useCallback(() => setGen(null), []);
  const openViewer = useCallback((item: MediaItem | null) => setViewer(item), []);
  const openSection = useCallback((id: SectionId) => { setSection(id); setTabState('home'); }, []);
  const closeSection = useCallback(() => setSection(null), []);
  const openDraft = useCallback((draft: Draft) => {
    setPrompt(draft.prompt); setStyle(draft.style); setSection(draft.section); setTabState('home');
    window.setTimeout(() => composerRef.current?.focus(), 0);
  }, []);
  const toggleSaved = useCallback((id: string) => {
    setPrefs((current) => ({ ...current, saved: current.saved.includes(id) ? current.saved.filter((x) => x !== id) : [...current.saved, id] }));
  }, []);
  const usePrompt = useCallback((value: string) => {
    setPrompt(value); setViewer(null); setSection(null); setTabState('home');
    window.setTimeout(() => composerRef.current?.focus(), 0);
  }, []);
  const focusComposer = useCallback(() => composerRef.current?.focus(), []);
  const login = useCallback(async (email: string, password: string) => {
    const result = await authLogin(email, password);
    if (!result.ok) return result.error;
    setUser(result.session);
    return null;
  }, []);
  const register = useCallback(async (email: string, password: string) => {
    const result = await authRegister(email, password);
    if (!result.ok) return result.error;
    setUser(result.session);
    return null;
  }, []);
  const logout = useCallback(() => { authLogout(); setUser(null); setViewer(null); setSection(null); setTabState('home'); }, []);

  const mine = useMemo(() => creations.map(creationToMedia), [creations]);
  const value: Store = {
    user, tab, setTab, category, setCategory, mine, saved: prefs.saved, vip: prefs.vip, setVip,
    vipOpen, setVipOpen, name: prefs.name, setName, quality: prefs.quality, setQuality,
    ratio: '9:16', setRatio, duration: 6, setDuration, autoplay: prefs.autoplay, setAutoplay,
    adult: prefs.adult, setAdult, prompt, setPrompt, style, setStyle, kind, setKind,
    section, openSection, closeSection, studio, openStudio, closeStudio, gen, startGen, closeGen,
    viewer, openViewer, openDraft, addCreation, removeCreation, clearAll, toggleSaved, usePrompt,
    login, register, logout, toast, toasts, focusComposer, composerRef,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useApp(): Store {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}
