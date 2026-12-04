import type { Ctx, Env, Layer, SceneConfig } from './types';
import { makePalette, type Palette } from './palette';
import { createSky, drawRays, drawSky, populateSky, type Sky } from './sky';
import { drawParticles, makeParticles, type Particles } from './particles';
import { drawGrade, drawGrain, drawLetterbox, drawVignette, drawWatermark, letterboxSize, makeGrain } from './post';
import {
  addForeground,
  addSubjects,
  buildCity,
  buildDesert,
  buildForest,
  buildHills,
  buildMountains,
  buildSea,
  buildSpace,
  buildStreet,
  buildVillage,
  motionFor,
  type Build,
} from './terrains';
import { buildRoom, buildSchool } from './interiors';
import { easeInOut, easeOut, makeNoise, mulberry32 } from './util';

export interface Scene {
  cfg: SceneConfig;
  W: number;
  H: number;
  pal: Palette;
  sky: Sky;
  layers: Layer[];
  /** Camera travel in px per second. */
  rate: number;
  duration: number;
  grain: HTMLCanvasElement;
  particles: Particles[];
  watermark: boolean;
}

const appear = (r: number, a: number, b: number) => easeOut((r - a) / (b - a));

/** Build every shape of the scene once; frames are then drawn from this description. */
export function buildScene(cfg: SceneConfig, W: number, H: number, duration: number, watermark: boolean): Scene {
  const rng = mulberry32(cfg.seed || 1);
  const noise = makeNoise(rng);
  const pal = makePalette(cfg.time, cfg.style, cfg.weather, cfg.terrain);
  const m = motionFor(cfg, W, H);
  const b: Build = {
    cfg,
    rng,
    noise,
    pal,
    W,
    H,
    portrait: H > W * 1.1,
    sky: createSky(),
    layers: [],
    span: m.rate * duration,
    rate: m.rate,
    ground: null,
    perch: null,
    waterY: null,
    fg: null,
  };

  switch (cfg.terrain) {
    case 'city':
      buildCity(b);
      break;
    case 'street':
      buildStreet(b);
      break;
    case 'room':
      buildRoom(b);
      break;
    case 'school':
      buildSchool(b);
      break;
    case 'desert':
      buildDesert(b);
      break;
    case 'sea':
      buildSea(b);
      break;
    case 'forest':
      buildForest(b);
      break;
    case 'village':
      buildVillage(b);
      break;
    case 'hills':
      buildHills(b);
      break;
    case 'space':
      buildSpace(b);
      break;
    default:
      buildMountains(b);
  }

  populateSky(b.sky, cfg, pal, W, H, rng);
  if (b.sky.rays && cfg.terrain !== 'city') {
    const strength = cfg.style === 'anime' ? 1 : 0.7;
    b.layers.splice(Math.min(2, b.layers.length), 0, {
      depth: 0,
      draw: (ctx, env, e) => drawRays(ctx, env, b.sky, pal, e, strength),
    });
  }
  addSubjects(b, m);
  addForeground(b);

  const { weather, style, terrain, time, extras } = cfg;
  const night = time === 'night' || time === 'dusk';
  const particles: Particles[] = [];
  if (weather === 'rain') particles.push(makeParticles('rain', 230, rng));
  if (weather === 'snow') particles.push(makeParticles('snow', 150, rng));
  if (weather === 'fog' || terrain === 'forest') particles.push(makeParticles('fog', 6, rng));
  if (extras.fireflies || (night && (terrain === 'forest' || terrain === 'hills' || terrain === 'village'))) {
    particles.push(makeParticles('fireflies', 28, rng));
  }
  if (extras.petals || extras.flowers || (style === 'anime' && (terrain === 'hills' || terrain === 'village' || terrain === 'forest') && rng() < 0.6)) {
    particles.push(makeParticles('petals', 36, rng));
  }
  if (terrain === 'desert') particles.push(makeParticles('dust', 40, rng));
  if (style === 'anime' && (night || terrain === 'space')) particles.push(makeParticles('sparkles', 26, rng));

  return { cfg, W, H, pal, sky: b.sky, layers: b.layers, rate: m.rate, duration, grain: makeGrain(rng), particles, watermark };
}

/**
 * Draw one frame. `t` is the animation time in seconds; `reveal` (0..1) is the
 * build-up progress used while the scene is being "generated" live.
 */
/** Draw a scene at an explicit camera position and time (the film renderer drives this). */
export function drawSceneAt(ctx: Ctx, scene: Scene, env: Env, reveal = 1, fadeIn = true): void {
  const { cfg } = scene;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  drawSky(ctx, env, scene.sky, scene.pal, appear(reveal, 0, 0.3));
  const n = scene.layers.length;
  for (let i = 0; i < n; i++) {
    const a = 0.12 + (0.5 * i) / n;
    const e = appear(reveal, a, a + 0.32);
    if (e > 0) scene.layers[i].draw(ctx, env, e);
  }

  const pe = appear(reveal, 0.7, 1);
  for (const p of scene.particles) drawParticles(ctx, env, p, scene.pal, pe);

  if (pe > 0) {
    const style = cfg.style;
    ctx.globalAlpha = pe;
    drawGrade(ctx, env, style);
    ctx.globalAlpha = 1;
    drawVignette(ctx, env, style === 'cinematic' ? 0.5 : style === 'anime' ? 0.22 : 0.34);
    drawGrain(ctx, env, scene.grain, style === 'cinematic' ? 0.1 : style === 'anime' ? 0.03 : 0.06, env.t, pe);
    if (style === 'cinematic') {
      ctx.globalAlpha = pe;
      drawLetterbox(ctx, env);
      ctx.globalAlpha = 1;
    }
    if (scene.watermark) drawWatermark(ctx, env, style === 'cinematic' ? letterboxSize(env) : 0, pe);
  }

  // short fade-in from black at the start of the finished clip
  if (fadeIn && reveal >= 1 && env.t < 0.35) {
    ctx.globalAlpha = 1 - Math.max(0, env.t) / 0.35;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, env.W, env.H);
  }
  ctx.restore();
}

/** One frame of a standalone clip: the camera slowly zooms in while it tracks its subject. */
export function drawFrame(ctx: Ctx, scene: Scene, t: number, reveal = 1): void {
  const env: Env = {
    W: scene.W,
    H: scene.H,
    t,
    scroll: scene.rate * Math.max(0, t),
    zoom: 1 + 0.05 * easeInOut(t / scene.duration),
    reveal,
  };
  drawSceneAt(ctx, scene, env, reveal, true);
}
