import type { Ctx, Env, SceneConfig } from './types';
import type { Palette } from './palette';
import { clamp, mix, rgba } from './util';

export interface Star {
  x: number;
  y: number;
  r: number;
  ph: number;
  sp: number;
  big: boolean;
}

export interface Cloud {
  sprite: HTMLCanvasElement;
  w: number;
  h: number;
  x: number;
  y: number;
  speed: number;
  alpha: number;
  depth: number;
}

export interface Sky {
  stars: Star[];
  clouds: Cloud[];
  sun: { x: number; y: number; r: number } | null;
  moon: { x: number; y: number; r: number; crescent: boolean } | null;
  planet: { x: number; y: number; r: number; ring: boolean } | null;
  rainbow: boolean;
  aurora: boolean;
  shooting: boolean;
  rays: boolean;
  nebula: boolean;
  horizon: number;
  crisp: boolean;
  underlit: boolean;
}

export function createSky(): Sky {
  return {
    stars: [],
    clouds: [],
    sun: null,
    moon: null,
    planet: null,
    rainbow: false,
    aurora: false,
    shooting: false,
    rays: false,
    nebula: false,
    horizon: 0,
    crisp: false,
    underlit: false,
  };
}

function makeCloudSprite(
  rng: () => number,
  w: number,
  h: number,
  pal: Palette,
  crisp: boolean,
  underlit: boolean,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  const x = c.getContext('2d')!;
  const n = Math.max(5, Math.round(w / (h * 0.36)));
  const puffs: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const bump = Math.sin(Math.PI * u);
    const r = h * (0.15 + 0.3 * bump * (0.5 + 0.5 * rng()));
    puffs.push({ x: u * w, y: h * 0.76 - r * 0.62, r });
  }
  const top = underlit ? pal.cloudDark : pal.cloudLight;
  const bot = underlit ? pal.cloudLight : pal.cloudDark;

  if (crisp) {
    x.beginPath();
    for (const p of puffs) {
      x.moveTo(p.x + p.r, p.y);
      x.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    }
    x.rect(w * 0.1, h * 0.68, w * 0.8, h * 0.16);
    const g = x.createLinearGradient(0, h * 0.08, 0, h * 0.86);
    g.addColorStop(0, top);
    g.addColorStop(0.5, mix(top, bot, 0.3));
    g.addColorStop(1, bot);
    x.fillStyle = g;
    x.fill();
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = rgba(underlit ? '#ffffff' : pal.cloudDark, 0.26);
    for (const p of puffs) {
      x.beginPath();
      x.arc(p.x + p.r * 0.28, p.y + p.r * 0.5, p.r * 0.82, 0, Math.PI * 2);
      x.fill();
    }
    x.globalCompositeOperation = 'source-over';
  } else {
    for (const p of puffs) {
      const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 1.5);
      g.addColorStop(0, rgba(top, 0.62));
      g.addColorStop(0.6, rgba(top, 0.24));
      g.addColorStop(1, rgba(top, 0));
      x.fillStyle = g;
      x.fillRect(p.x - p.r * 1.5, p.y - p.r * 1.5, p.r * 3, p.r * 3);
    }
    for (const p of puffs) {
      const yy = underlit ? p.y + p.r * 0.6 : p.y - p.r * 0.45;
      const g = x.createRadialGradient(p.x, yy, 0, p.x, yy, p.r * 1.15);
      g.addColorStop(0, rgba(bot, 0.5));
      g.addColorStop(1, rgba(bot, 0));
      x.fillStyle = g;
      x.fillRect(p.x - p.r * 1.2, yy - p.r * 1.2, p.r * 2.4, p.r * 2.4);
    }
  }
  return c;
}

/** Fill stars, sun/moon and clouds. Call after the terrain has set `sky.horizon`. */
export function populateSky(
  sky: Sky,
  cfg: SceneConfig,
  pal: Palette,
  W: number,
  H: number,
  rng: () => number,
): void {
  const { time, weather, style, terrain, extras } = cfg;
  const u = Math.min(W, H) / 720;
  const hz = sky.horizon;
  const space = terrain === 'space';
  const night = time === 'night' || time === 'dusk';
  sky.crisp = style === 'anime';
  sky.underlit = time === 'sunset' || time === 'dawn';
  sky.rainbow = !!extras.rainbow;
  sky.aurora = !!extras.aurora;
  sky.shooting = !!extras.shooting || (space && rng() < 0.6);
  sky.nebula = space || !!extras.milkyway;

  const count = Math.round((space ? 520 : 260) * pal.stars);
  for (let i = 0; i < count; i++) {
    const big = rng() < 0.045;
    sky.stars.push({
      x: rng() * W,
      y: Math.pow(rng(), 1.25) * hz * 1.02,
      r: (big ? 1.7 + rng() * 1.2 : 0.5 + rng() * 0.9) * u,
      ph: rng() * 6.283,
      sp: 0.8 + rng() * 2.6,
      big,
    });
  }

  if (!space && !night && weather !== 'rain') {
    const high = time === 'day' ? 0.2 : time === 'dawn' ? 0.5 : 0.56;
    sky.sun = { x: W * (0.3 + rng() * 0.4), y: high * H, r: (time === 'day' ? 26 : 40) * u };
    sky.rays = style === 'anime' || !!extras.rays || terrain === 'forest' || time === 'day';
  }
  if (!space && night && (extras.moon || rng() < 0.75)) {
    sky.moon = {
      x: W * (0.24 + rng() * 0.5),
      y: H * (0.15 + rng() * 0.12),
      r: (extras.moon ? 40 : 30) * u,
      crescent: !!extras.crescent,
    };
  }
  if (space && (extras.planet || extras.saturn || rng() < 0.65)) {
    sky.planet = { x: W * 0.66, y: H * 0.3, r: Math.min(W, H) * 0.24, ring: !!extras.saturn };
  }

  const cover =
    weather === 'rain' ? 11 : weather === 'cloudy' || weather === 'snow' ? 9 : weather === 'fog' ? 6 : space ? 0 : night ? 3 : style === 'anime' ? 6 : 4;
  for (let i = 0; i < cover; i++) {
    const big = i < 2;
    const w = W * (big ? 0.75 + rng() * 0.35 : 0.38 + rng() * 0.4);
    const h = w * (sky.crisp ? 0.34 + rng() * 0.1 : 0.26 + rng() * 0.1);
    const top = H * 0.03;
    const bottom = Math.max(top + 10, hz - h - H * 0.03);
    const y = top + (bottom - top) * Math.pow(rng(), big ? 0.7 : 1.15);
    sky.clouds.push({
      sprite: makeCloudSprite(rng, w, h, pal, sky.crisp, sky.underlit),
      w,
      h,
      x: rng() * (W + w),
      y,
      speed: (1.5 + rng() * 4) * u * (weather === 'rain' ? 4 : 1),
      alpha: weather === 'rain' ? 0.75 + rng() * 0.2 : night ? 0.35 + rng() * 0.25 : 0.62 + rng() * 0.33,
      depth: 0.004 + rng() * 0.01,
    });
  }
}

function sparkle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 2.2);
  ctx.quadraticCurveTo(x, y, x + r * 2.2, y);
  ctx.quadraticCurveTo(x, y, x, y + r * 2.2);
  ctx.quadraticCurveTo(x, y, x - r * 2.2, y);
  ctx.quadraticCurveTo(x, y, x, y - r * 2.2);
  ctx.fill();
}

function drawStars(ctx: Ctx, env: Env, sky: Sky, pal: Palette): void {
  const fade = env.H * 0.22;
  ctx.fillStyle = '#ffffff';
  for (const s of sky.stars) {
    const tw = 0.55 + 0.45 * Math.sin(env.t * s.sp + s.ph);
    ctx.globalAlpha = pal.stars * tw * clamp((sky.horizon - s.y) / fade);
    if (s.big) sparkle(ctx, s.x, s.y, s.r);
    else {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawNebula(ctx: Ctx, env: Env, pal: Palette): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const blobs: [number, number, number, string, number][] = [
    [0.25, 0.3, 0.55, '#7c3aed', 0.36],
    [0.72, 0.42, 0.5, '#db2777', 0.28],
    [0.5, 0.16, 0.45, '#2563eb', 0.25],
    [0.84, 0.14, 0.3, '#a855f7', 0.2],
  ];
  const m = Math.max(env.W, env.H);
  for (const [fx, fy, fr, c, a] of blobs) {
    const x = fx * env.W + Math.sin(env.t * 0.05 + fx * 9) * 6;
    const y = fy * env.H;
    const r = fr * m;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, a));
    g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
  void pal;
}

function drawAurora(ctx: Ctx, env: Env): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const { W, H, t } = env;
  for (let k = 0; k < 3; k++) {
    const base = H * (0.2 + k * 0.09);
    const g = ctx.createLinearGradient(0, base - H * 0.22, 0, base + H * 0.1);
    const mid = k === 1 ? 'rgba(160,120,255,0.36)' : 'rgba(90,255,190,0.34)';
    g.addColorStop(0, 'rgba(120,255,200,0)');
    g.addColorStop(0.55, mid);
    g.addColorStop(1, 'rgba(120,255,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-20, base + H * 0.1);
    for (let x = -20; x <= W + 20; x += 16) {
      const y = base + Math.sin((x / W) * 5 + t * 0.35 + k * 2.1) * H * 0.035 + Math.sin((x / W) * 11 - t * 0.5 + k) * H * 0.015;
      ctx.lineTo(x, y - H * 0.2);
    }
    ctx.lineTo(W + 20, base + H * 0.1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawRainbow(ctx: Ctx, env: Env, sky: Sky): void {
  const cx = env.W * 0.5;
  const cy = sky.horizon + env.H * 0.12;
  const r = Math.max(env.W, env.H) * 0.52;
  const cols = ['#ff5a5a', '#ffb347', '#fff275', '#6ee7a0', '#5ab8ff', '#a78bfa'];
  ctx.save();
  ctx.globalAlpha *= 0.42;
  ctx.lineWidth = r * 0.022;
  cols.forEach((c, i) => {
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.arc(cx, cy, r - i * r * 0.022, Math.PI, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();
}

function drawSun(ctx: Ctx, sun: { x: number; y: number; r: number }, pal: Palette): void {
  const { x, y, r } = sun;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 9);
  g.addColorStop(0, rgba(pal.glow, 0.72));
  g.addColorStop(0.22, rgba(pal.glow, 0.3));
  g.addColorStop(1, rgba(pal.glow, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 9, y - r * 9, r * 18, r * 18);
  ctx.restore();
  const c = ctx.createRadialGradient(x, y, 0, x, y, r);
  c.addColorStop(0, '#ffffff');
  c.addColorStop(0.62, pal.sun);
  c.addColorStop(0.9, rgba(pal.sun, 0.95));
  c.addColorStop(1, rgba(pal.sun, 0));
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawMoon(
  ctx: Ctx,
  moon: { x: number; y: number; r: number; crescent: boolean },
  pal: Palette,
): void {
  const { x, y, r, crescent } = moon;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 5);
  g.addColorStop(0, rgba(pal.moon, 0.3));
  g.addColorStop(1, rgba(pal.moon, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
  ctx.restore();

  const c = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  c.addColorStop(0, '#ffffff');
  c.addColorStop(1, pal.moon);
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  if (crescent) {
    // Cut the disc with an offset circle painted in the local sky colour.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - r * 2, y - r * 2, r * 4, r * 4);
    ctx.arc(x + r * 0.42, y - r * 0.18, r * 0.92, 0, Math.PI * 2, true);
    ctx.clip('evenodd');
    ctx.fillStyle = mix(pal.skyTop, pal.skyMid, 0.5);
    ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    ctx.restore();
  } else {
    ctx.fillStyle = rgba(pal.skyMid, 0.22);
    for (const [dx, dy, rr] of [
      [-0.3, -0.2, 0.2],
      [0.25, 0.3, 0.14],
      [0.1, -0.45, 0.1],
      [-0.4, 0.35, 0.11],
    ]) {
      ctx.beginPath();
      ctx.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlanet(
  ctx: Ctx,
  p: { x: number; y: number; r: number; ring: boolean },
  pal: Palette,
): void {
  const { x, y, r } = p;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.7);
  g.addColorStop(0, rgba(pal.glow, 0.3));
  g.addColorStop(1, rgba(pal.glow, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4);
  ctx.restore();

  const ring = (from: number, to: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.38);
    ctx.strokeStyle = rgba('#e9d5ff', 0.55);
    ctx.lineWidth = r * 0.11;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.75, r * 0.42, 0, from, to);
    ctx.stroke();
    ctx.strokeStyle = rgba('#f5d0fe', 0.3);
    ctx.lineWidth = r * 0.05;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 2.05, r * 0.5, 0, from, to);
    ctx.stroke();
    ctx.restore();
  };
  if (p.ring) ring(Math.PI, Math.PI * 2);

  const b = ctx.createRadialGradient(x - r * 0.45, y - r * 0.45, r * 0.1, x, y, r);
  b.addColorStop(0, mix(pal.accent, '#ffffff', 0.4));
  b.addColorStop(0.55, pal.accent);
  b.addColorStop(1, mix(pal.accent, '#05020f', 0.82));
  ctx.fillStyle = b;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 5; i++) ctx.fillRect(x - r, y - r * 0.7 + i * r * 0.3, r * 2, r * 0.09);
  ctx.restore();

  if (p.ring) ring(0, Math.PI);
}

function drawShooting(ctx: Ctx, env: Env): void {
  const { W, H, t } = env;
  const shots: [number, number, number, number][] = [
    [1.1, 0.72, 0.18, 0.5],
    [3.4, 0.3, 0.1, 0.42],
    [5.6, 0.55, 0.22, 0.55],
  ];
  for (const [start, fx, fy, len] of shots) {
    const k = (t - start) / 0.75;
    if (k < 0 || k > 1) continue;
    const x0 = fx * W;
    const y0 = fy * H;
    const dx = -len * W;
    const dy = len * H * 0.55;
    const hx = x0 + dx * k;
    const hy = y0 + dy * k;
    const tail = 0.28;
    const g = ctx.createLinearGradient(hx, hy, hx - dx * tail, hy - dy * tail);
    g.addColorStop(0, `rgba(255,255,255,${(0.95 * Math.sin(Math.PI * k)).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(1.2, Math.min(W, H) / 420);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx - dx * tail, hy - dy * tail);
    ctx.stroke();
  }
}

function drawClouds(ctx: Ctx, env: Env, sky: Sky, e: number): void {
  for (const c of sky.clouds) {
    const span = env.W + c.w * 2;
    let x = (c.x + env.t * c.speed + env.scroll * c.depth) % span;
    if (x < 0) x += span;
    ctx.globalAlpha = c.alpha * e;
    ctx.drawImage(c.sprite, x - c.w, c.y);
  }
}

export function drawSky(ctx: Ctx, env: Env, sky: Sky, pal: Palette, e: number): void {
  const { W, H } = env;
  const g = ctx.createLinearGradient(0, 0, 0, Math.max(H * 0.72, sky.horizon + H * 0.08));
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.58, pal.skyMid);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (e <= 0) return;

  ctx.save();
  ctx.globalAlpha = e;
  if (sky.nebula) drawNebula(ctx, env, pal);
  if (pal.stars > 0) drawStars(ctx, env, sky, pal);
  if (sky.aurora) drawAurora(ctx, env);
  if (sky.rainbow) drawRainbow(ctx, env, sky);
  if (sky.planet) drawPlanet(ctx, sky.planet, pal);
  if (sky.sun) drawSun(ctx, sky.sun, pal);
  if (sky.moon) drawMoon(ctx, sky.moon, pal);
  if (sky.shooting) drawShooting(ctx, env);
  drawClouds(ctx, env, sky, e);
  ctx.restore();
}

/** Soft light shafts radiating from the sun. */
export function drawRays(ctx: Ctx, env: Env, sky: Sky, pal: Palette, e: number, strength = 1): void {
  if (!sky.sun || e <= 0) return;
  const { x, y } = sky.sun;
  const R = Math.hypot(env.W, env.H) * 0.9;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = e * strength;
  const n = 18;
  const g = ctx.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, rgba(pal.glow, 0.15));
  g.addColorStop(0.5, rgba(pal.glow, 0.045));
  g.addColorStop(1, rgba(pal.glow, 0));
  ctx.fillStyle = g;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + env.t * 0.03 + Math.sin(i * 12.9898) * 0.2;
    const wd = 0.018 + 0.034 * (0.5 + 0.5 * Math.sin(i * 78.233 + env.t * 0.4));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a - wd) * R, y + Math.sin(a - wd) * R);
    ctx.lineTo(x + Math.cos(a + wd) * R, y + Math.sin(a + wd) * R);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
