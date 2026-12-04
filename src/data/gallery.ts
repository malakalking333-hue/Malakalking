import type { CategoryId, GalleryItem, SectionId } from '../types';
import animeSunset from '../assets/gallery/anime-sunset-town.jpg';
import animeNeon from '../assets/gallery/anime-neon-city.jpg';
import animeTrain from '../assets/gallery/anime-summer-train.jpg';
import kidsKite from '../assets/sections/kids-cover.jpg';
import kidsRainbow from '../assets/sections/kids-item.jpg';

const VIDEO = 'https://videos.pexels.com/video-files/';
const VTHUMB = 'https://images.pexels.com/videos/';
const PHOTO = 'https://images.pexels.com/photos/';

const video = (
  id: number,
  file: string,
  thumb: string,
  duration: number,
  title: string,
  prompt: string,
  categories: CategoryId[],
  author: string,
  section?: SectionId,
): GalleryItem => ({
  id: `v-${id}`,
  type: 'video',
  title,
  prompt,
  categories,
  section,
  author,
  duration,
  src: `${VIDEO}${id}/${file}`,
  poster: `${VTHUMB}${thumb}?auto=compress&cs=tinysrgb&fit=crop&h=640&w=360`,
  posterLg: `${VTHUMB}${thumb}?auto=compress&cs=tinysrgb&fit=crop&h=1280&w=720`,
});

const photo = (id: number, title: string, prompt: string, categories: CategoryId[], author: string, section?: SectionId): GalleryItem => ({
  id: `p-${id}`,
  type: 'image',
  title,
  prompt,
  categories,
  section,
  author,
  src: `${PHOTO}${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1200`,
  poster: `${PHOTO}${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=480`,
  posterLg: `${PHOTO}${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1200`,
});

const art = (key: string, src: string, title: string, prompt: string, categories: CategoryId[], section?: SectionId): GalleryItem => ({
  id: `a-${key}`,
  type: 'image',
  title,
  prompt,
  categories,
  section,
  author: 'malakalking',
  src,
  poster: src,
  posterLg: src,
});

/** Inspiration gallery. Stock footage comes from Pexels; the anime stills are generated artwork. */
export const GALLERY: GalleryItem[] = [
  video(39162159, '16665083_1080_1920_60fps.mp4', '39162159/pexels-photo-39162159.jpeg', 14, 'جبال عند الغسق', 'سلسلة جبال هادئة وقت الغروب مع ضباب خفيف على القمم، إضاءة سينمائية دافئة', ['cinematic', 'trend'], 'azra melek'),
  art('sunset', animeSunset, 'مدينة عند الغروب', 'مسافر يقف على تلة ويطل على مدينة صغيرة على النيل وقت الغروب، أسلوب انمي', ['anime', 'trend']),
  art('kids-kite', kidsKite, 'طائرة ورقية', 'قطة بيضاء تجري في حقل زهور وتطارد طائرة ورقية، كرتون أطفال', ['trend'], 'kids'),
  art('kids-rainbow', kidsRainbow, 'قوس قزح', 'قطة صغيرة تقف على تلة وتراقب قوس قزح فوق المدينة، كرتون أطفال', ['trend'], 'kids'),
  video(30233284, '12961822_1080_1920_30fps.mp4', '30233284/pexels-photo-30233284.jpeg', 11, 'قيادة تحت المطر', 'سيارة تسير في شارع ممطر مساءً وانعكاسات الأضواء على الأسفلت', ['trend'], 'Dr Photographer'),
  photo(17741209, 'بورتريه نيون', 'بورتريه فتاة بكنزة صوفية تحت أضواء نيون ملونة، إضاءة درامية', ['trend'], 'Beyzanur K.'),
  video(8929211, '8929211-hd_1080_1920_30fps.mp4', '8929211/pexels-photo-8929211.jpeg', 16, 'رقص على الرصيف', 'فتاة ترقص على رصيف الشارع بحماس، حركة سريعة، إضاءة طبيعية', ['dance', 'trend'], 'RDNE Stock project'),
  art('neon', animeNeon, 'شارع نيون', 'فتاة بمعطف مطر تمشي في شارع ليلي ممطر بأضواء نيون، أسلوب انمي', ['anime']),
  video(40922714, '17496737_1080_1920_30fps.mp4', '40922714/pexels-photo-40922714.jpeg', 32, 'أمواج البحر', 'تصوير جوي لأمواج البحر وهي تتكسر على الصخور، مياه فيروزية', ['cinematic', 'trend'], 'Suarez Media'),
  photo(10079452, 'جزيرة عائمة', 'سرير على جزيرة خزامى عائمة عند الشروق، عالم خيالي هادئ', ['cinematic', 'trend'], 'Mo Eid'),
  video(34741383, '14727478_1080_1920_30fps.mp4', '34741383/pexels-photo-34741383.jpeg', 14, 'قطط تلعب', 'قطتان تلعبان في الحديقة، حركة مرحة، تصوير قريب', ['comedy', 'trend'], 'Dursen'),
  video(19797595, '19797595-hd_1080_1920_60fps.mp4', '19797595/pexels-photo-19797595.jpeg', 10, 'كثبان رملية', 'صحراء واسعة بكثبان رملية ذهبية وخطوط ضوء وظل، تصوير سينمائي', ['cinematic'], 'Andrey Denin'),
  art('train', animeTrain, 'قطار الصيف', 'قطار يعبر جسراً حجرياً فوق وادٍ أخضر تحت سماء صيفية، أسلوب انمي', ['anime']),
  video(8928243, '8928243-hd_1080_1920_30fps.mp4', '8928243/adult-airbrush-architecture-art-8928243.jpeg', 12, 'رقص في المدينة', 'راقصة محترفة ترقص في شارع المدينة، حركة بطيئة، ألوان دافئة', ['dance', 'trend'], 'RDNE Stock project'),
  photo(12449032, 'رجل بنظارة', 'رجل أنيق بنظارة شمسية أمام خلفية وردية وصفراء، أسلوب مجلة', ['trend'], 'Bruno Casttro'),
  video(40360817, '17243437_1080_1920_30fps.mp4', '40360817/pexels-photo-40360817.jpeg', 26, 'غابة ضبابية', 'غابة خضراء مع ضباب الصباح وأشعة الشمس تتخلل الأشجار', ['cinematic'], 'Matthias Groeneveld'),
  video(12902301, '12902301-hd_1080_1920_30fps.mp4', '12902301/africa-desert-dune-dunes-12902301.jpeg', 10, 'مشي على الرمال', 'شخص يمشي على كثيب رملي في الصحراء وقت الغروب', ['cinematic'], 'Mike Derkach'),
  photo(26797524, 'دوامة ألوان', 'دوامة لونية ناعمة بدرجات البنفسجي والوردي، فن تجريدي', ['trend'], 'Robert Clark'),
  video(15365455, '15365455-hd_1080_1920_30fps.mp4', '15365455/pexels-photo-15365455.jpeg', 22, 'أشعة الشمس بين الأشجار', 'أشعة الشمس تتسلل بين أشجار الغابة الكثيفة، ضوء ذهبي ناعم', ['cinematic', 'trend'], 'Matthias Groeneveld'),
  video(5335581, '5335581-hd_1080_1920_30fps.mp4', '5335581/cats-katt-djur-animals-5335581.jpeg', 62, 'قطة مشاغبة', 'قطة مشاغبة تلعب على السجادة، حركة سريعة ومضحكة', ['comedy'], 'Julieta Eriksson'),
  video(28829625, '12488565_1080_1920_30fps.mp4', '28829625/pexels-photo-28829625.jpeg', 51, 'كلب يلعب بالحذاء', 'كلب مرح يركض في البيت حاملًا حذاءً، حركة مضحكة', ['comedy', 'trend'], 'Moises Caro'),
  video(10871104, '10871104-hd_1080_1920_30fps.mp4', '10871104/pexels-photo-10871104.jpeg', 10, 'كلاب تلعب في الثلج', 'كلاب تلعب في الثلج في الحديقة، حركة مرحة', ['comedy', 'trend'], 'Anna Bondarenko'),
  photo(39838823, 'رقصة على الشاطئ', 'زوجان يرقصان على الشاطئ وقت الغروب، إضاءة ذهبية ناعمة', ['trend', 'cinematic'], 'Breno Cardoso', 'romantic'),
  photo(27490979, 'عناق عند الغروب', 'زوجان يتعانقان تحت غروب الشمس، أجواء رومانسية', ['trend', 'cinematic'], 'Breno Cardoso', 'romantic'),
  photo(30743882, 'قلب من الأيدي', 'زوجان يشكلان قلبًا بأيديهما أمام غروب الشمس', ['trend', 'cinematic'], 'Eden FC', 'romantic'),
  video(6973246, '6973246-hd_1080_1920_24fps.mp4', '6973246/pexels-photo-6973246.jpeg', 10, 'قائد دراجة نارية', 'قائد دراجة نارية يسير ليلًا في شارع مضاء، أسلوب إثارة وأكشن', ['cinematic', 'trend'], 'ArtHouse Studio', 'adults'),
  video(40323908, '17226024_1080_1920_30fps.mp4', '40323908/pexels-photo-40323908.jpeg', 55, 'متسابق بأضواء الليل', 'متسابق بملابس مضيئة في مهرجان ليلي، أجواء حماسية', ['cinematic', 'trend'], 'Stephen Leonardi', 'adults'),
  photo(30681514, 'ظل وإضاءة', 'ظل فتاة مع إضاءة ملونة مجردة، تكوين فني', ['trend'], 'Rachel Brooks'),
  video(16934543, '16934543-hd_1080_1920_30fps.mp4', '16934543/pexels-photo-16934543.jpeg', 8, 'شارع هادئ', 'شارع هادئ في المدينة مع عمارة قديمة وضوء مصباح واحد، أجواء ليلية', ['trend', 'cinematic'], 'Mohammed Abubakr'),
  video(4753978, '4753978-hd_1080_1920_25fps.mp4', '4753978/choreography-dance-dancer-dancing-4753978.jpeg', 17, 'رقصة حرة', 'راقصة تؤدي رقصة حرة في مكان مفتوح، حركة انسيابية', ['dance'], 'olia danilevich'),
  photo(10377281, 'بحيرة وردية', 'حقل وردي وبحيرة هادئة تحت غيوم وردية، ألوان باستيل', ['cinematic'], 'Mo Eid'),
  video(27946633, '12269128_1080_1920_30fps.mp4', '27946633/beautiful-nature-blue-mountains-brahmatal-lake-trek-ex-route-adventures-27946633.jpeg', 33, 'غروب وشجرة وحيدة', 'شمس تغرب خلف سلسلة جبال مع شجرة وحيدة في المقدمة، ألوان ذهبية', ['cinematic'], 'Ex Route Adventures'),
  photo(14997164, 'ضوء أحمر', 'بورتريه فتاة تحت ضوء أحمر ووردي، نظرة عصرية', ['trend'], 'Daniil Kondrashin'),
  video(8151972, '8151972-hd_1080_1920_30fps.mp4', '8151972/adult-architecture-asia-asian-8151972.jpeg', 9, 'شاب في الشارع', 'شاب يمشي في شارع مزدحم، إضاءة طبيعية، أسلوب واقعي', ['trend'], 'RDNE Stock project'),
  photo(11592813, 'قوس الأحلام', 'قوس حجري وبركة عاكسة عند الفجر، مشهد حالم', ['cinematic'], 'Mo Eid'),
  photo(13187054, 'سلم مضيء', 'سلم هندسي مضيء بتدرجات لونية ناعمة، فن رقمي', ['cinematic'], 'Steve A Johnson'),
  photo(28510453, 'وجه هندسي', 'وجه إنساني متداخل مع نقوش هندسية، أسلوب مستقبلي', ['trend'], 'Steve A Johnson'),
  photo(34133564, 'عمارة بيضاء', 'مبنى أبيض بسيط بخطوط هندسية تحت سماء زرقاء صافية', ['cinematic'], 'Volker Thimm'),
  photo(29544833, 'زاوية صفراء', 'زاوية مبنى أصفر تحت سماء زرقاء، تباين لوني قوي', ['cinematic'], 'Nathan Marcam'),
  photo(33556063, 'بيت الشاطئ', 'بيت شاطئي بسيط بألوان الباستيل تحت سماء صافية', ['cinematic'], 'Osas'),
];
