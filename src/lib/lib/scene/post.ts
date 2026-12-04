import type { Ctx, Env, StyleId } from './types';

export function makeGrain(rng: () => number): HTMLCanvasElement {
  const size = 160;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const x = c.getContext('2d')!;
  const img = x.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(rng() * 255);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return c;
}

/** Final colour grade: teal/orange for cinematic, a soft bright lift for anime. */
export function drawGrade(ctx: Ctx, env: Env, style: StyleId): void {
  if (style === 'cinematic') {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    const g = ctx.createLinearGradient(0, 0, 0, env.H);
    g.addColorStop(0, 'rgba(20,90,120,0.38)');
    g.addColorStop(0.55, 'rgba(120,60,90,0.12)');
    g.addColorStop(1, 'rgba(255,130,50,0.3)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, env.W, env.H);
    ctx.restore();
  } else if (style === 'anime') {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = 'rgba(255,225,240,0.22)';
    ctx.fillRect(0, 0, env.W, env.H);
    ctx.restore();
  }
}

export function drawVignette(ctx: Ctx, env: Env, strength: number): void {
  const r = Math.hypot(env.W, env.H) / 2;
  const g = ctx.createRadialGradient(env.W / 2, env.H * 0.48, r * 0.45, env.W / 2, env.H * 0.5, r * 1.02);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, env.W, env.H);
}

export function drawGrain(ctx: Ctx, env: Env, grain: HTMLCanvasElement, amount: number, t: number, a = 1): void {
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = amount * a;
  const ox = Math.floor((t * 977) % 160);
  const oy = Math.floor((t * 613) % 160);
  ctx.translate(-ox, -oy);
  ctx.fillStyle = ctx.createPattern(grain, 'repeat')!;
  ctx.fillRect(0, 0, env.W + 160, env.H + 160);
  ctx.restore();
}

export function letterboxSize(env: Env): number {
  return Math.round(env.H * 0.085);
}

export function drawLetterbox(ctx: Ctx, env: Env): void {
  const bar = letterboxSize(env);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, env.W, bar);
  ctx.fillRect(0, env.H - bar, env.W, bar);
}

export function drawWatermark(ctx: Ctx, env: Env, inset: number, a = 1): void {
  const s = Math.min(env.W, env.H) / 720;
  ctx.save();
  ctx.globalAlpha = 0.6 * a;
  ctx.font = `800 ${Math.round(20 * s)}px Cairo, "Segoe UI", sans-serif`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.direction = 'ltr';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 6 * s;
  ctx.fillText('malakalking', 18 * s, env.H - inset - 14 * s);
  ctx.restore();
}
