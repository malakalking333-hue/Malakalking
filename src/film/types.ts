import type { AspectRatio, Quality } from '../lib/generate';
import type { SceneConfig, Subject, TerrainId } from '../lib/scene/types';

export type FilmType = 'short' | 'film' | 'long' | 'series';
export type CapLang = 'ar-eg' | 'ar' | 'en' | 'fr' | 'de' | 'es' | 'tr';
export type VoiceType = 'none' | 'man' | 'woman' | 'child' | 'elder' | 'robot';
export type MusicMood = 'none' | 'calm' | 'epic' | 'happy' | 'dark' | 'romantic' | 'kids' | 'space';
export type FilterId = 'none' | 'warm' | 'cool' | 'noir' | 'vivid' | 'bw';
export type Transition = 'cut' | 'fade' | 'dissolve';
export type Camera = 'track' | 'drift' | 'zoom-in' | 'zoom-out';
export type CharacterKind = 'cartoon' | 'avatar' | 'youth' | 'adults' | 'kids';
export type Template = 'none' | 'comedy' | 'horror' | 'romantic' | 'kids' | 'religious' | 'action' | 'historical' | 'space';
export type BeatKey = 'intro' | 'place' | 'hero' | 'walk' | 'meet' | 'night' | 'storm' | 'calm' | 'happy' | 'end';

export interface CharacterPreset {
  id: string;
  name: string;
  /** How the character is called in captions. */
  hero: string;
  kind: CharacterKind;
  subject: Subject;
}

export interface Shot {
  id: string;
  kind: 'scene' | 'title' | 'end';
  cfg: SceneConfig;
  duration: number;
  transition: Transition;
  camera: Camera;
  beat: BeatKey;
  text: string;
  enabled: boolean;
}

export interface FilmSettings {
  idea: string;
  type: FilmType;
  /** Target length in seconds (per episode for a series). */
  duration: number;
  episodes: number;
  genres: string[];
  character: string;
  gender: 'm' | 'f';
  sidekick: string;
  scenes: TerrainId[];
  template: Template;
  /** 0 = chosen automatically from the length. */
  shotCount: number;
  capLang: CapLang;
  captions: boolean;
  captionColor: string;
  captionSize: 'sm' | 'md' | 'lg';
  voice: VoiceType;
  music: MusicMood;
  filter: FilterId;
  transition: Transition;
  /** Zoom strength 0..1. */
  zoom: number;
  watermark: string;
  title: string;
  end: string;
  quality: Quality;
  ratio: AspectRatio;
}

export interface FilmProject {
  id: string;
  seed: number;
  episode: number;
  settings: FilmSettings;
  shots: Shot[];
  duration: number;
}

export const FILM_TYPES: { id: FilmType; name: string; min: number; max: number; step: number; unit: 's' | 'min'; genres: string[]; hint: string }[] = [
  { id: 'short', name: 'فيديو قصير', min: 1, max: 60, step: 1, unit: 's', genres: ['cartoon', 'avatar', 'youth', 'adults', 'kids'], hint: 'من ثانية إلى 60 ثانية' },
  { id: 'film', name: 'فيلم قصير', min: 1, max: 10, step: 1, unit: 'min', genres: ['cartoon', 'avatar', 'youth', 'adults', 'horror', 'comedy', 'drama'], hint: 'من دقيقة إلى 10 دقايق' },
  { id: 'long', name: 'فيلم طويل', min: 10, max: 30, step: 1, unit: 'min', genres: ['cartoon', 'avatar', 'youth', 'adults', 'action', 'historical'], hint: 'من 10 إلى 30 دقيقة — أحسن مدة الناس تكمّلها' },
  { id: 'series', name: 'مسلسل', min: 10, max: 20, step: 1, unit: 'min', genres: ['cartoon', 'avatar', 'youth', 'adults'], hint: 'الحلقة من 10 إلى 20 دقيقة' },
];

export const GENRE_NAMES: Record<string, string> = {
  cartoon: 'كرتون',
  avatar: 'أفاتار',
  youth: 'شباب',
  adults: 'كبار',
  kids: 'أطفال',
  horror: 'رعب',
  comedy: 'كوميدي',
  drama: 'دراما',
  action: 'أكشن',
  historical: 'تاريخي',
};

export const CAP_LANGS: { id: CapLang; name: string; bcp: string }[] = [
  { id: 'ar-eg', name: 'عامية مصرية', bcp: 'ar-EG' },
  { id: 'ar', name: 'فصحى', bcp: 'ar-SA' },
  { id: 'en', name: 'English', bcp: 'en-US' },
  { id: 'fr', name: 'Français', bcp: 'fr-FR' },
  { id: 'de', name: 'Deutsch', bcp: 'de-DE' },
  { id: 'es', name: 'Español', bcp: 'es-ES' },
  { id: 'tr', name: 'Türkçe', bcp: 'tr-TR' },
];

export const VOICES: { id: VoiceType; name: string; pitch: number; rate: number }[] = [
  { id: 'none', name: 'بدون صوت', pitch: 1, rate: 1 },
  { id: 'man', name: 'راجل', pitch: 0.55, rate: 0.95 },
  { id: 'woman', name: 'ست', pitch: 1.45, rate: 1.05 },
  { id: 'child', name: 'طفل', pitch: 1.9, rate: 1.15 },
  { id: 'elder', name: 'عجوز', pitch: 0.45, rate: 0.8 },
  { id: 'robot', name: 'روبوت', pitch: 0.2, rate: 0.9 },
];

export const MUSIC_MOODS: { id: MusicMood; name: string }[] = [
  { id: 'none', name: 'بدون موسيقى' },
  { id: 'calm', name: 'هادية' },
  { id: 'epic', name: 'ملحمية' },
  { id: 'happy', name: 'مرحة' },
  { id: 'dark', name: 'غامضة' },
  { id: 'romantic', name: 'رومانسية' },
  { id: 'kids', name: 'أطفال' },
  { id: 'space', name: 'فضاء' },
];

export const FILTERS: { id: FilterId; name: string }[] = [
  { id: 'none', name: 'بدون فلتر' },
  { id: 'warm', name: 'دافئ' },
  { id: 'cool', name: 'بارد' },
  { id: 'noir', name: 'أبيض وأسود درامي' },
  { id: 'vivid', name: 'ألوان قوية' },
  { id: 'bw', name: 'أبيض وأسود' },
];

export const SCENE_OPTIONS: { id: TerrainId; name: string }[] = [
  { id: 'room', name: 'بيت' },
  { id: 'school', name: 'مدرسة' },
  { id: 'street', name: 'شارع' },
  { id: 'desert', name: 'صحرا' },
  { id: 'sea', name: 'بحر' },
  { id: 'city', name: 'مدينة' },
  { id: 'space', name: 'فضاء' },
  { id: 'mountains', name: 'جبال' },
  { id: 'forest', name: 'غابة' },
  { id: 'village', name: 'قرية' },
  { id: 'hills', name: 'حقول' },
];

export const TEMPLATES: { id: Template; name: string }[] = [
  { id: 'none', name: 'بدون قالب' },
  { id: 'comedy', name: 'قالب كوميدي' },
  { id: 'horror', name: 'قالب رعب' },
  { id: 'romantic', name: 'قالب رومانسي' },
  { id: 'kids', name: 'قالب أطفال' },
  { id: 'religious', name: 'قالب ديني' },
  { id: 'action', name: 'قالب أكشن' },
  { id: 'historical', name: 'قالب تاريخي' },
  { id: 'space', name: 'قالب فضاء' },
];

export const CAPTION_COLORS = ['#ffffff', '#ffe066', '#7dd3fc', '#f9a8d4', '#86efac', '#fdba74'];

const P = (id: string, name: string, hero: string, kind: CharacterKind, subject: Subject): CharacterPreset => ({ id, name, hero, kind, subject });

/** Ready-made characters. Every human one can be switched to male or female in the studio. */
export const CHARACTERS: CharacterPreset[] = [
  P('boy', 'ولد', 'البطل', 'cartoon', { id: 'person', action: 'walk', child: true, look: { gender: 'm', age: 'child', headScale: 1.25 } }),
  P('girl', 'بنت', 'البطلة', 'cartoon', { id: 'person', action: 'walk', child: true, look: { gender: 'f', age: 'child', headScale: 1.25 } }),
  P('princess', 'أميرة', 'الأميرة', 'cartoon', { id: 'person', action: 'walk', look: { gender: 'f', age: 'teen', outfit: 'princess', headScale: 1.2 } }),
  P('robot', 'روبوت', 'الروبوت', 'cartoon', { id: 'robot', action: 'walk' }),
  P('cat', 'قطة', 'القطة', 'cartoon', { id: 'cat', action: 'walk' }),
  P('dog', 'كلب', 'الكلب', 'cartoon', { id: 'dog', action: 'walk' }),
  P('horse', 'حصان', 'الحصان', 'cartoon', { id: 'horse', action: 'walk' }),
  P('camel', 'جمل', 'الجمل', 'cartoon', { id: 'camel', action: 'walk' }),
  P('avatar_boy', 'أفاتار ولد', 'الأفاتار', 'avatar', { id: 'person', action: 'walk', child: true, look: { gender: 'm', age: 'child', headScale: 1.6 } }),
  P('avatar_girl', 'أفاتار بنت', 'الأفاتار', 'avatar', { id: 'person', action: 'walk', child: true, look: { gender: 'f', age: 'child', headScale: 1.6 } }),
  P('avatar_man', 'أفاتار رجل', 'الأفاتار', 'avatar', { id: 'person', action: 'walk', look: { gender: 'm', age: 'adult', headScale: 1.5 } }),
  P('avatar_woman', 'أفاتار سيدة', 'الأفاتار', 'avatar', { id: 'person', action: 'walk', look: { gender: 'f', age: 'adult', headScale: 1.5 } }),
  P('avatar_robot', 'أفاتار روبوت', 'الروبوت', 'avatar', { id: 'robot', action: 'walk' }),
  P('youth_egy', 'شاب مصري', 'الشاب', 'youth', { id: 'person', action: 'walk', look: { gender: 'm', age: 'teen', outfit: 'galabeya' } }),
  P('youth_egy_f', 'فتاة مصرية', 'الفتاة', 'youth', { id: 'person', action: 'walk', look: { gender: 'f', age: 'teen' } }),
  P('youth_gulf', 'شاب خليجي', 'الشاب الخليجي', 'youth', { id: 'person', action: 'walk', look: { gender: 'm', age: 'teen', outfit: 'thobe' } }),
  P('youth_foreign', 'شاب أجنبي', 'الشاب الأجنبي', 'youth', { id: 'person', action: 'walk', look: { gender: 'm', age: 'teen', outfit: 'suit' } }),
  P('youth_foreign_f', 'فتاة أجنبية', 'الفتاة الأجنبية', 'youth', { id: 'person', action: 'walk', look: { gender: 'f', age: 'teen', outfit: 'suit' } }),
  P('man', 'راجل', 'الراجل', 'adults', { id: 'person', action: 'walk', look: { gender: 'm', age: 'adult' } }),
  P('woman', 'ست', 'الست', 'adults', { id: 'person', action: 'walk', look: { gender: 'f', age: 'adult' } }),
  P('old_man', 'راجل كبير', 'الراجل الكبير', 'adults', { id: 'person', action: 'walk', look: { gender: 'm', age: 'elder' } }),
  P('old_woman', 'ست كبيرة', 'الست الكبيرة', 'adults', { id: 'person', action: 'walk', look: { gender: 'f', age: 'elder' } }),
  P('grandma', 'جدة', 'الجدة', 'adults', { id: 'person', action: 'walk', look: { gender: 'f', age: 'elder', headScale: 1.15 } }),
  P('astronaut', 'رائد فضاء', 'رائد الفضاء', 'adults', { id: 'person', action: 'walk', look: { gender: 'm', age: 'adult', outfit: 'astronaut' } }),
  P('kid_boy', 'طفل', 'الطفل', 'kids', { id: 'person', action: 'walk', child: true, look: { gender: 'm', age: 'child' } }),
  P('kid_girl', 'طفلة', 'الطفلة', 'kids', { id: 'person', action: 'walk', child: true, look: { gender: 'f', age: 'child' } }),
];

export const SIDEKICKS: { id: string; name: string; subject?: Subject }[] = [
  { id: 'none', name: 'بدون' },
  { id: 'cat', name: 'قطة', subject: { id: 'cat', action: 'walk' } },
  { id: 'dog', name: 'كلب', subject: { id: 'dog', action: 'walk' } },
  { id: 'horse', name: 'حصان', subject: { id: 'horse', action: 'walk' } },
  { id: 'camel', name: 'جمل', subject: { id: 'camel', action: 'walk' } },
  { id: 'robot', name: 'روبوت', subject: { id: 'robot', action: 'walk' } },
  { id: 'friend', name: 'صاحب', subject: { id: 'person', action: 'walk', look: { gender: 'm', age: 'teen' } } },
  { id: 'friend_f', name: 'صاحبة', subject: { id: 'person', action: 'walk', look: { gender: 'f', age: 'teen' } } },
];

export const DEFAULT_SETTINGS: FilmSettings = {
  idea: '',
  type: 'short',
  duration: 20,
  episodes: 5,
  genres: ['cartoon'],
  character: 'boy',
  gender: 'm',
  sidekick: 'none',
  scenes: [],
  template: 'none',
  shotCount: 0,
  capLang: 'ar-eg',
  captions: true,
  captionColor: '#ffffff',
  captionSize: 'md',
  voice: 'none',
  music: 'calm',
  filter: 'none',
  transition: 'fade',
  zoom: 0.12,
  watermark: '',
  title: '',
  end: '',
  quality: '720p',
  ratio: '16:9',
};

export function durationLabel(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  return m ? `${m} د ${s % 60 ? `${s % 60} ث` : ''}`.trim() : `${s} ث`;
}
