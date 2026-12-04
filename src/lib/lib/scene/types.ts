export type StyleId = 'cinematic' | 'anime' | 'realistic';
export type TerrainId = 'mountains' | 'city' | 'street' | 'desert' | 'sea' | 'forest' | 'village' | 'hills' | 'space' | 'room' | 'school';
export type TimeId = 'sunset' | 'night' | 'dawn' | 'day' | 'dusk';
export type WeatherId = 'clear' | 'rain' | 'snow' | 'fog' | 'cloudy';
export type SubjectId =
  | 'person'
  | 'cat'
  | 'dog'
  | 'horse'
  | 'camel'
  | 'car'
  | 'boat'
  | 'birds'
  | 'plane'
  | 'balloon'
  | 'rocket'
  | 'lanterns'
  | 'fire'
  | 'robot';

/** How a human (or robot) character is drawn. Combinations give many distinct shapes. */
export interface Look {
  gender?: 'm' | 'f';
  age?: 'child' | 'teen' | 'adult' | 'elder';
  outfit?: 'princess' | 'astronaut' | 'thobe' | 'galabeya' | 'suit';
  /** Avatar-style characters get a bigger head. */
  headScale?: number;
}
export type ActionId = 'walk' | 'run' | 'dance' | 'stand' | 'sit';

export interface Subject {
  id: SubjectId;
  action: ActionId;
  child?: boolean;
  look?: Look;
}

/** Everything the renderer needs, derived from the user's prompt. */
export interface SceneConfig {
  seed: number;
  style: StyleId;
  terrain: TerrainId;
  time: TimeId;
  weather: WeatherId;
  subjects: Subject[];
  extras: Record<string, boolean>;
  /** Arabic labels of the elements understood from the prompt. */
  tags: string[];
}

export type Ctx = CanvasRenderingContext2D;

export interface Env {
  W: number;
  H: number;
  /** Animation time in seconds. */
  t: number;
  /** Camera travel in px (at depth 1). */
  scroll: number;
  zoom: number;
  reveal: number;
}

export interface Layer {
  /** Parallax factor: 0 = infinitely far, 1 = the plane the subject walks on. */
  depth: number;
  draw: (ctx: Ctx, env: Env, e: number) => void;
}
