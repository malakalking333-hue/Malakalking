import { hashString, mulberry32 } from '../lib/scene/util';
import { parsePrompt } from '../lib/scene/prompt';
import type { SceneConfig, StyleId, Subject, TerrainId, TimeId, WeatherId } from '../lib/scene/types';
import { CHARACTERS, SIDEKICKS, type BeatKey, type CapLang, type FilmProject, type FilmSettings, type FilterId, type MusicMood, type Shot, type Template } from './types';

const BEATS: Exclude<BeatKey, 'intro' | 'end'>[] = ['place', 'hero', 'walk', 'meet', 'walk', 'night', 'storm', 'calm', 'happy'];

/** Scene names for captions: Arabic, then English, French, German, Spanish, Turkish. */
const PLACE: Record<TerrainId, [string, string, string, string, string, string]> = {
  room: ['البيت', 'the house', 'la maison', 'dem Haus', 'la casa', 'ev'],
  school: ['المدرسة', 'the school', "l'école", 'der Schule', 'la escuela', 'okul'],
  street: ['الشارع', 'the street', 'la rue', 'der Straße', 'la calle', 'sokak'],
  desert: ['الصحرا', 'the desert', 'le désert', 'der Wüste', 'el desierto', 'çöl'],
  sea: ['البحر', 'the sea', 'la mer', 'dem Meer', 'el mar', 'deniz'],
  city: ['المدينة', 'the city', 'la ville', 'der Stadt', 'la ciudad', 'şehir'],
  space: ['الفضاء', 'space', "l'espace", 'dem Weltraum', 'el espacio', 'uzay'],
  mountains: ['الجبال', 'the mountains', 'les montagnes', 'den Bergen', 'las montañas', 'dağlar'],
  forest: ['الغابة', 'the forest', 'la forêt', 'dem Wald', 'el bosque', 'orman'],
  village: ['القرية', 'the village', 'le village', 'dem Dorf', 'el pueblo', 'köy'],
  hills: ['الحقول', 'the fields', 'les champs', 'den Feldern', 'los campos', 'tarlalar'],
};

export const placeName = (t: TerrainId, lang: CapLang) => PLACE[t][lang === 'ar-eg' || lang === 'ar' ? 0 : lang === 'en' ? 1 : lang === 'fr' ? 2 : lang === 'de' ? 3 : lang === 'es' ? 4 : 5];

const HERO_WORD: Record<Exclude<CapLang, 'ar-eg' | 'ar'>, string> = { en: 'our hero', fr: 'notre héros', de: 'unser Held', es: 'nuestro héroe', tr: 'kahramanımız' };

/** One line of story per story beat, in every caption language. */
export const BEAT_TEXT: Record<BeatKey, Record<CapLang, string>> = {
  intro: { 'ar-eg': 'كان يا ما كان…', ar: 'كان يا ما كان…', en: 'Once upon a time…', fr: 'Il était une fois…', de: 'Es war einmal…', es: 'Érase una vez…', tr: 'Bir zamanlar…' },
  place: {
    'ar-eg': 'في {place}… الدنيا كانت هادية',
    ar: 'في {place}… كان كل شيء هادئًا',
    en: 'Somewhere in {place}, all was quiet',
    fr: 'Quelque part à {place}, tout était calme',
    de: 'Irgendwo in {place} war alles still',
    es: 'En algún lugar de {place}, todo estaba en calma',
    tr: '{place} bir yerde her şey sakindi',
  },
  hero: {
    'ar-eg': 'وهنا ظهر {hero}… وبداية حكايتنا',
    ar: 'وظهر {hero}… وهنا بدأت الحكاية',
    en: 'Then {hero} appeared — and the story began',
    fr: 'Puis {hero} apparut… et l’histoire commença',
    de: 'Dann erschien {hero} — und die Geschichte begann',
    es: 'Entonces apareció {hero}… y empezó la historia',
    tr: 'Sonra {hero} belirdi — ve hikâye başladı',
  },
  walk: {
    'ar-eg': 'ماشي في طريقه… وقلبه مليان أمل',
    ar: 'يمشي في طريقه… وقلبه مليء بالأمل',
    en: 'Walking on, heart full of hope',
    fr: 'Il avance, le cœur plein d’espoir',
    de: 'Er geht weiter, das Herz voller Hoffnung',
    es: 'Sigue caminando, con el corazón lleno de esperanza',
    tr: 'Yürümeye devam ediyor, kalbi umut dolu',
  },
  meet: {
    'ar-eg': 'قابل صاحبه في السكة… ومن ساعتها مشيوا سوا',
    ar: 'قابل صديقه في الطريق… وسارا معًا',
    en: 'A friend joined along the way — and they walked together',
    fr: 'Un ami l’accompagna — et ils marchèrent ensemble',
    de: 'Ein Freund kam dazu — und sie gingen gemeinsam',
    es: 'Un amigo se unió al camino — y caminaron juntos',
    tr: 'Yolda bir katıldı — birlikte yürüdüler',
  },
  night: {
    'ar-eg': 'الليل هدّ على الدنيا… والنجوم بتغني',
    ar: 'سكن الليل… والنجوم تتغنى',
    en: 'Night fell, and the stars sang',
    fr: 'La nuit tomba, et les étoiles chantèrent',
    de: 'Die Nacht brach an, und die Sterne sangen',
    es: 'Cayó la noche, y las estrellas cantaron',
    tr: 'Gece çöktü, yıldızlar şarkı söyledi',
  },
  storm: {
    'ar-eg': 'والدنيا اتقلبت… بس هو ما استسلمش',
    ar: 'اشتدت العاصفة… لكنه لم يستسلم',
    en: 'The storm raged — but he never gave up',
    fr: 'La tempête fit rage — mais il n’abandonna pas',
    de: 'Der Sturm tobte — aber er gab nicht auf',
    es: 'La tormenta arreció — pero no se rindió',
    tr: 'Fırtına koptu — ama o pes etmedi',
  },
  calm: {
    'ar-eg': 'وبعد الغيم… طلع النور تاني',
    ar: 'بعد الغيوم… عاد الضياء',
    en: 'After the clouds, the light returned',
    fr: 'Après les nuages, la lumière revint',
    de: 'Nach den Wolken kam das Licht zurück',
    es: 'Tras las nubes, volvió la luz',
    tr: 'Bulutlardan sonra ışık geri döndü',
  },
  happy: {
    'ar-eg': 'وفي الآخر… الفرحة اتكملت',
    ar: 'وفي النهاية… اكتملت الفرحة',
    en: 'And at last, joy was complete',
    fr: 'Et enfin, la joie fut complète',
    de: 'Und am Ende war das Glück vollkommen',
    es: 'Y al final, la alegría fue completa',
    tr: 'Ve sonunda mutluluk tamamlandı',
  },
  end: { 'ar-eg': 'النهاية', ar: 'النهاية', en: 'The End', fr: 'Fin', de: 'Ende', es: 'Fin', tr: 'Son' },
};

interface Look {
  scenes: TerrainId[];
  music: MusicMood;
  filter: FilterId;
  time: TimeId;
  weather: WeatherId;
  style: StyleId;
  extras: string[];
}

const TEMPLATE: Record<Template, Look> = {
  none: { scenes: [], music: 'calm', filter: 'none', time: 'sunset', weather: 'clear', style: 'cinematic', extras: [] },
  comedy: { scenes: ['hills', 'village', 'street', 'room'], music: 'happy', filter: 'vivid', time: 'day', weather: 'clear', style: 'realistic', extras: [] },
  horror: { scenes: ['forest', 'village', 'street'], music: 'dark', filter: 'cool', time: 'night', weather: 'fog', style: 'cinematic', extras: ['moon'] },
  romantic: { scenes: ['sea', 'village', 'hills', 'city'], music: 'romantic', filter: 'warm', time: 'sunset', weather: 'clear', style: 'cinematic', extras: ['petals'] },
  kids: { scenes: ['hills', 'room', 'school', 'village'], music: 'kids', filter: 'vivid', time: 'day', weather: 'clear', style: 'anime', extras: ['flowers'] },
  religious: { scenes: ['village', 'desert', 'sea'], music: 'calm', filter: 'warm', time: 'dawn', weather: 'clear', style: 'cinematic', extras: ['lanterns'] },
  action: { scenes: ['city', 'street', 'desert', 'mountains'], music: 'epic', filter: 'cool', time: 'night', weather: 'rain', style: 'cinematic', extras: ['neon'] },
  historical: { scenes: ['desert', 'village', 'mountains'], music: 'epic', filter: 'warm', time: 'dawn', weather: 'clear', style: 'cinematic', extras: ['pyramids'] },
  space: { scenes: ['space'], music: 'space', filter: 'cool', time: 'night', weather: 'clear', style: 'cinematic', extras: ['planet', 'stars'] },
};

/** The look of a film: template first, then the chosen genres, then the idea itself. */
export function lookOf(s: FilmSettings, parsed: ReturnType<typeof parsePrompt>): Look {
  const base = TEMPLATE[s.template] ?? TEMPLATE.none;
  const look: Look = { ...base, scenes: base.scenes.length ? [...base.scenes] : [], extras: [...base.extras] };
  const g = s.genres;
  if (g.includes('horror')) {
    look.time = 'night';
    look.weather = 'fog';
    look.music = 'dark';
    look.filter = 'cool';
    look.extras.push('moon');
  }
  if (g.includes('comedy')) {
    look.music = 'happy';
    look.filter = 'vivid';
    look.time = 'day';
  }
  if (g.includes('action')) {
    look.music = 'epic';
    look.filter = 'cool';
    look.weather = 'rain';
  }
  if (g.includes('drama')) {
    look.music = 'calm';
    look.filter = 'warm';
  }
  if (g.includes('historical')) {
    look.extras.push('pyramids');
    look.time = 'dawn';
    look.weather = 'clear';
  }
  if (g.includes('cartoon') || g.includes('avatar') || g.includes('kids')) look.style = 'anime';
  if (s.template === 'none' && g.length === 0) look.time = parsed.time;
  return look;
}

export function characterFor(s: FilmSettings) {
  const preset = CHARACTERS.find((c) => c.id === s.character) ?? CHARACTERS[0];
  const subject = { ...preset.subject, look: preset.subject.look ? { ...preset.subject.look, gender: s.gender } : undefined };
  return { preset, subject };
}

export function filmTitle(s: FilmSettings): string {
  const t = s.title.trim();
  if (t) return t;
  const idea = s.idea.trim();
  return idea ? (idea.length > 60 ? `${idea.slice(0, 60)}…` : idea) : 'فيلم جديد';
}

export function shotCaption(shot: Shot): string {
  return shot.kind === 'scene' ? shot.text : '';
}

export function captionFor(beat: BeatKey, lang: CapLang, terrain: TerrainId, hero: string): string {
  let text = BEAT_TEXT[beat][lang] ?? BEAT_TEXT[beat]['ar-eg'];
  const isAr = lang === 'ar-eg' || lang === 'ar';
  return text.replace('{place}', placeName(terrain, lang)).replace('{hero}', isAr ? hero : HERO_WORD[lang]);
}

const uid = () => Math.random().toString(36).slice(2, 9);

/** Write the whole film from the idea and the chosen settings: a title card, story beats, an end card. */
export function makeFilm(s: FilmSettings, seed: number, episode = 1): FilmProject {
  const rng = mulberry32(seed >>> 0);
  const parsed = parsePrompt(s.idea || 'فيلم', 'cinematic', seed);
  const look = lookOf(s, parsed);
  const { preset, subject } = characterFor(s);
  const scenes: TerrainId[] = s.scenes.length ? s.scenes : look.scenes.length ? look.scenes : [parsed.terrain];
  const total = Math.max(1, s.duration);
  const withCards = total >= 15;
  const cardTime = withCards ? Math.min(4, total * 0.08) : 0;
  const sceneTime = total - cardTime * (withCards ? 2 : 0);
  const autoCount = Math.max(1, Math.round(sceneTime / (total <= 60 ? 5 : total <= 600 ? 10 : 25)));
  const count = Math.max(1, Math.min(50, s.shotCount || autoCount));
  const sceneDur = Math.max(0.5, sceneTime / count);

  const shots: Shot[] = [];
  if (withCards) {
    shots.push({ id: uid(), kind: 'title', cfg: emptyCfg(seed, look.style), duration: cardTime, transition: 'cut', camera: 'drift', beat: 'intro', text: '', enabled: true });
  }
  const side = SIDEKICKS.find((k) => k.id === s.sidekick)?.subject;
  const hasWalker = (beat: BeatKey) => beat !== 'place';
  for (let i = 0; i < count; i++) {
    const beat = BEATS[i % BEATS.length];
    const terrain = scenes[i % scenes.length];
    const time: TimeId = beat === 'night' || beat === 'storm' ? 'night' : beat === 'calm' ? 'dawn' : beat === 'happy' ? 'sunset' : i >= 3 && scenes.length > 1 && rng() < 0.35 ? 'day' : look.time;
    const weather: WeatherId = beat === 'storm' ? (look.weather === 'clear' ? 'rain' : look.weather) : beat === 'calm' || beat === 'happy' ? 'clear' : look.weather;
    const subjects: Subject[] = !hasWalker(beat) ? [] : [subject, ...(side ? [{ ...side, look: side.look ? { ...side.look, gender: s.gender } : undefined }] : [])];
    if (!hasWalker(beat) && rng() < 0.4) subjects.push({ id: 'birds', action: 'walk' });
    const walker = hasWalker(beat);
    const camera: Shot['camera'] = !walker ? 'drift' : i % 3 === 0 ? 'zoom-in' : i % 3 === 1 ? 'track' : 'zoom-out';
    const cfg: SceneConfig = {
      seed: (seed + i * 7919) >>> 0,
      style: look.style,
      terrain,
      time,
      weather,
      subjects,
      extras: { ...Object.fromEntries(look.extras.map((e) => [e, true])), ...(parsed.extras.pyramids ? { pyramids: true } : {}) },
      tags: [],
    };
    shots.push({ id: uid(), kind: 'scene', cfg, duration: sceneDur, transition: i === 0 && !withCards ? 'cut' : s.transition, camera, beat, text: captionFor(beat, s.capLang, terrain, preset.hero), enabled: true });
  }
  if (withCards) {
    shots.push({ id: uid(), kind: 'end', cfg: emptyCfg(seed, look.style), duration: cardTime, transition: s.transition, camera: 'drift', beat: 'end', text: '', enabled: true });
  }
  return { id: uid(), seed, episode, settings: s, shots, duration: shots.reduce((a, sh) => a + sh.duration, 0) };
}

function emptyCfg(seed: number, style: StyleId): SceneConfig {
  return { seed, style, terrain: 'hills', time: 'day', weather: 'clear', subjects: [], extras: {}, tags: [] };
}

/** "Change the scene": a new variation of one shot (new seed, next place in the list). */
export function rerollShot(shot: Shot, s: FilmSettings, scenes: TerrainId[]): Shot {
  const idx = scenes.indexOf(shot.cfg.terrain);
  const terrain = scenes.length > 1 ? scenes[(idx + 1) % scenes.length] : shot.cfg.terrain;
  const seed = (hashString(shot.id + Math.random()) ^ shot.cfg.seed) >>> 0;
  const { preset } = characterFor(s);
  const times: TimeId[] = ['sunset', 'day', 'night', 'dawn'];
  const time = shot.beat === 'night' ? 'night' : times[(times.indexOf(shot.cfg.time) + 1) % times.length];
  return {
    ...shot,
    cfg: { ...shot.cfg, seed: (seed ^ time.length) >>> 0, terrain, time, subjects: shot.cfg.subjects.map((x) => ({ ...x })) },
    camera: shot.camera === 'zoom-in' ? 'zoom-out' : shot.camera === 'zoom-out' ? 'track' : 'zoom-in',
    text: captionFor(shot.beat, s.capLang, terrain, preset.hero),
  };
}

/** Recompute caption texts after a language change. */
export function relang(project: FilmProject, s: FilmSettings): FilmProject {
  const { preset } = characterFor(s);
  return { ...project, settings: s, shots: project.shots.map((sh) => (sh.kind === 'scene' ? { ...sh, text: captionFor(sh.beat, s.capLang, sh.cfg.terrain, preset.hero) } : sh)) };
}
