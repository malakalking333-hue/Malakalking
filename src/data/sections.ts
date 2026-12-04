import type { StyleId } from '../lib/scene/types';
import type { GalleryItem, SectionId } from '../types';
import kidsCover from '../assets/sections/kids-cover.jpg';
import animeCover from '../assets/sections/anime-cover.jpg';
import adultsCover from '../assets/sections/adults-cover.jpg';

export interface SectionDef {
  id: SectionId;
  title: string;
  subtitle: string;
  /** Cover image. */
  image: string;
  /** Style preselected when creating from this section. */
  style: StyleId;
  /** Starter prompt the user can edit. */
  prompt: string;
  /** Ready-made prompts to try. */
  examples: string[];
  /** Mood picker (used by the "request a video your way" section). */
  moods?: { label: string; prompt: string }[];
  /** Requires an 18+ confirmation before entering. */
  adult?: boolean;
  /** Which gallery items belong to the section. */
  matches: (g: GalleryItem) => boolean;
}

const crop = (url: string) => `${url}?auto=compress&cs=tinysrgb&fit=crop&w=800&h=500`;

export const SECTIONS: SectionDef[] = [
  {
    id: 'kids',
    title: 'كارتون أطفال',
    subtitle: 'قصص وشخصيات لطيفة بألوان مبهجة',
    image: kidsCover,
    style: 'anime',
    prompt: 'قطة لطيفة تطارد فراشة في حقل الزهور',
    examples: ['قطة صغيرة تركض في حقل الزهور', 'كلب صغير يلعب في الحديقة', 'حصان صغير يركض في الحقل'],
    matches: (g) => g.section === 'kids',
  },
  {
    id: 'anime',
    title: 'انمي',
    subtitle: 'مشاهد انمي بخلفيات مرسومة وألوان زاهية',
    image: animeCover,
    style: 'anime',
    prompt: 'فتاة تقف على تلة وتطل على مدينة صغيرة على البحر وقت الغروب',
    examples: ['فتاة بمعطف مطر تمشي في شارع ليلي ممطر بأضواء نيون', 'قطار يعبر جسرًا حجريًا فوق وادٍ أخضر', 'قطة بيضاء تتأمل القمر من سطح البيت'],
    matches: (g) => g.categories.includes('anime'),
  },
  {
    id: 'comedy',
    title: 'كوميدي',
    subtitle: 'لقطات خفيفة الظل لحيوانات ومواقف مضحكة',
    image: crop('https://images.pexels.com/videos/28829625/pexels-photo-28829625.jpeg'),
    style: 'realistic',
    prompt: 'كلب مرح يركض في البيت حاملًا حذاءً',
    examples: ['قطتان تلعبان في الحديقة', 'قطة مشاغبة تلعب على السجادة', 'كلاب تلعب في الثلج'],
    matches: (g) => g.categories.includes('comedy'),
  },
  {
    id: 'romantic',
    title: 'رومانسي',
    subtitle: 'لحظات دافئة بإضاءة ذهبية ومشاهد هادئة',
    image: crop('https://images.pexels.com/photos/39838823/pexels-photo-39838823.jpeg'),
    style: 'cinematic',
    prompt: 'زوجان يمشيان على الشاطئ وقت الغروب',
    examples: ['زوجان يرقصان على الشاطئ وقت الغروب', 'عرض زواج على قمة جبل عند الغروب', 'قلب من الأيدي أمام غروب الشمس'],
    matches: (g) => g.section === 'romantic',
  },
  {
    id: 'adults',
    title: 'للكبار',
    subtitle: 'إثارة وجريمة وأكشن بأجواء سينمائية (+18)',
    image: adultsCover,
    style: 'cinematic',
    prompt: 'سيارة تسرع في شارع ليلي ممطر',
    examples: ['محقق يقف في زقاق ممطر ليلًا تحت أضواء نيون', 'قائد دراجة نارية يسير ليلًا في شارع مضاء', 'رائد فضاء وحيد على سطح كوكب مجهول'],
    adult: true,
    matches: (g) => g.section === 'adults',
  },
  {
    id: 'mood',
    title: 'اطلب فيديو على مزاجك',
    subtitle: 'اختر مزاجك وعدّل الوصف، ونصنعه بكل الأنواع والمقاسات',
    image: crop('https://images.pexels.com/photos/17741209/pexels-photo-17741209.jpeg'),
    style: 'cinematic',
    prompt: '',
    examples: [],
    moods: [
      { label: 'فرحان', prompt: 'كلب مرح يركض في الحقل ويطارد فراشة' },
      { label: 'رومانسي', prompt: 'زوجان يمشيان على الشاطئ وقت الغروب' },
      { label: 'حماسي', prompt: 'سيارة رياضية تسرع ليلًا في شارع مضاء' },
      { label: 'هادي', prompt: 'بحر هادي وقت الشروق مع قارب صغير' },
      { label: 'غامض', prompt: 'قطة سوداء على سطح بيت في ليلة مقمرة' },
      { label: 'مبهج', prompt: 'حقل زهور ملونة في النهار مع عصافير' },
    ],
    matches: () => false,
  },
];
