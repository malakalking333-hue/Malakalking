import type { Ctx, Env, Layer, SceneConfig } from './types';
import type { Palette } from './palette';
import type { Sky } from './sky';
import { clamp, fbm, lerp, mix, rgba } from './util';
import { drawHero } from './people';
import {
  drawBalloon,
  drawBirds,
  drawBoat,
  drawCar,
  drawFire,
  drawLanterns,
  drawPetSit,
  drawPlane,
  drawQuad,
  drawRocket,
} from './subjects';

export interface Build {
  cfg: SceneConfig;
  rng: () => number;
  noise: (x: number) => number;
  pal: Palette;
  W: number;
  H: number;
  portrait: boolean;
  sky: Sky;
  layers: Layer[];
  /** Max camera travel in px (depth 1). */
  span: number;
  /** Camera travel in px per second (depth 1). */
  rate: number;
  /** Walking surface profile at depth 1 (world x → screen y). */
  ground: ((xw: number) => number) | null;
  /** Where a sitting pet goes. */
  perch: { x: number; y: number; depth: number } | null;
  waterY: number | null;
  fg: 'grass' | 'rock' | null;
}

export interface Motion {
  rate: number;
  /** The subject the camera tracks, if any. */
  walker: { kind: 'person' | 'robot' | 'cat' | 'dog' | 'horse' | 'camel'; action: string; h: number; freq: number } | null;
  car: boolean;
}

const unit = (b: Build) => Math.min(b.W, b.H) / 720;

function xform(ctx: Ctx, env: Env, depth: number): void {
  const z = 1 + (env.zoom - 1) * Math.min(1.4, 0.3 + depth * 0.7);
  ctx.translate(env.W / 2 + env.scroll * depth, env.H * 0.5);
  ctx.scale(z, z);
  ctx.translate(-env.W / 2, -env.H * 0.5);
}

function ridge(ctx: Ctx, a: number, b: number, step: number, y: (x: number) => number, bottom: number): void {
  ctx.beginPath();
  ctx.moveTo(a, bottom);
  for (let x = a; x < b; x += step) ctx.lineTo(x, y(x));
  ctx.lineTo(b, y(b));
  ctx.lineTo(b, bottom);
  ctx.closePath();
}

function pine(ctx: Ctx, x: number, base: number, h: number, w: number): void {
  ctx.beginPath();
  ctx.rect(x - w * 0.05, base - h * 0.25, w * 0.1, h * 0.27);
  for (let i = 0; i < 4; i++) {
    const y0 = base - h * (0.16 + 0.2 * i);
    const ww = w * 0.5 * (1 - i * 0.2);
    ctx.moveTo(x - ww, y0);
    ctx.lineTo(x, y0 - h * 0.36);
    ctx.lineTo(x + ww, y0);
  }
  ctx.fill();
}

function tree(ctx: Ctx, x: number, base: number, h: number): void {
  ctx.beginPath();
  ctx.rect(x - h * 0.035, base - h * 0.5, h * 0.07, h * 0.52);
  for (const [dx, dy, r] of [
    [0, -0.72, 0.26],
    [-0.2, -0.56, 0.2],
    [0.2, -0.58, 0.2],
    [0.05, -0.9, 0.18],
  ]) {
    ctx.moveTo(x + (dx + r) * h, base + dy * h);
    ctx.arc(x + dx * h, base + dy * h, r * h, 0, Math.PI * 2);
  }
  ctx.fill();
}

function palm(ctx: Ctx, x: number, base: number, h: number, lean: number, t: number, seed: number): void {
  const tx = x + lean * h;
  const ty = base - h;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.5, h * 0.035);
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x + lean * h * 0.2, base - h * 0.55, tx, ty);
  ctx.stroke();
  const n = 9;
  ctx.lineWidth = Math.max(1, h * 0.024);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * 0.5 + (i - (n - 1) / 2) * 0.42 + Math.sin(t * 1.1 + seed + i) * 0.035;
    const len = h * (0.34 + 0.08 * Math.sin(i * 1.7 + seed));
    const ex = tx + Math.cos(a) * len;
    const ey = ty + Math.sin(a) * len * 0.75 + len * 0.38;
    const mx = tx + Math.cos(a) * len * 0.55;
    const my = ty + Math.sin(a) * len * 0.75 - len * 0.12;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
  }
}

type GroundKind = 'grass' | 'sand' | 'street' | 'rock' | 'field';

interface GroundOpts {
  base: number;
  amp: number;
  f: number;
  color: string;
  kind: GroundKind;
  flowers?: boolean;
}

export function addGround(b: Build, o: GroundOpts): void {
  const { W, H, rng, noise, pal } = b;
  const u = unit(b);
  const seed = rng() * 90;
  const y = (x: number) => o.base - o.amp * (fbm(noise, (x / W) * o.f + seed, 2) - 0.5) * 2;
  const from = -W * 0.25;
  const to = W + b.span + W * 0.25;
  const details: { x: number; s: number; v: number; c: number }[] = [];
  const count = Math.round((to - from) / (W * 0.04));
  for (let i = 0; i < count; i++) details.push({ x: from + rng() * (to - from), s: 0.6 + rng() * 0.9, v: rng(), c: rng() });
  b.ground = y;
  b.layers.push({
    depth: 1,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, 1);
      ctx.globalAlpha = e;
      ctx.translate(0, (1 - e) * H * 0.04);
      const a = -env.scroll - 24;
      const z = W - env.scroll + 24;
      ridge(ctx, a, z, 6, y, H + 60);
      const g = ctx.createLinearGradient(0, o.base - o.amp, 0, o.base + 0.22 * H);
      g.addColorStop(0, o.color);
      g.addColorStop(1, mix(o.color, '#000000', 0.4));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.fillStyle = o.color;
      ctx.strokeStyle = o.color;
      ctx.lineCap = 'round';
      for (const d of details) {
        if (d.x < a - 60 || d.x > z + 60) continue;
        const gy = y(d.x) + 3;
        if (o.kind === 'grass') {
          const s = 9 * d.s * u;
          ctx.lineWidth = Math.max(1, 1.6 * u);
          ctx.beginPath();
          for (let k = -2; k <= 2; k++) {
            ctx.moveTo(d.x + k * s * 0.22, gy);
            ctx.quadraticCurveTo(d.x + k * s * 0.3, gy - s * 0.6, d.x + k * s * 0.5 + (d.v - 0.5) * s * 0.4, gy - s * (1.1 - Math.abs(k) * 0.2));
          }
          ctx.stroke();
          if (o.flowers && d.c > 0.45) {
            ctx.fillStyle = d.c > 0.8 ? '#ffe066' : d.c > 0.62 ? '#ff7aa8' : '#ffffff';
            ctx.beginPath();
            ctx.arc(d.x + (d.v - 0.5) * 10 * u, gy - s * (0.9 + d.c * 0.5), 2.4 * d.s * u, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = o.color;
          }
        } else if (o.kind === 'sand') {
          ctx.lineWidth = Math.max(1, 1.2 * u);
          ctx.globalAlpha = e * 0.5;
          ctx.strokeStyle = mix(o.color, pal.glow, 0.35);
          ctx.beginPath();
          ctx.moveTo(d.x, gy + 10 * d.s * u);
          ctx.quadraticCurveTo(d.x + 16 * d.s * u, gy + 4 * d.s * u, d.x + 34 * d.s * u, gy + 10 * d.s * u);
          ctx.stroke();
          ctx.globalAlpha = e;
          ctx.strokeStyle = o.color;
        } else if (o.kind === 'rock') {
          ctx.beginPath();
          ctx.ellipse(d.x, gy, 7 * d.s * u, 4 * d.s * u, 0, Math.PI, Math.PI * 2);
          ctx.fill();
        } else if (o.kind === 'street') {
          if (d.v > 0.55) {
            ctx.globalAlpha = e * 0.26;
            ctx.fillStyle = pal.window;
            ctx.fillRect(d.x, o.base + 0.05 * H, 0.05 * W, 3 * u);
            ctx.globalAlpha = e;
            ctx.fillStyle = o.color;
          }
        } else {
          ctx.lineWidth = Math.max(1, 1.4 * u);
          ctx.globalAlpha = e * 0.55;
          ctx.strokeStyle = mix(o.color, '#3f7a3a', 0.5);
          ctx.beginPath();
          ctx.moveTo(d.x, gy + 6 * u);
          ctx.lineTo(d.x + 2 * u, gy - 9 * d.s * u);
          ctx.stroke();
          ctx.globalAlpha = e;
          ctx.strokeStyle = o.color;
        }
      }
      ctx.restore();
    },
  });
}

/** Out-of-focus shapes very close to the lens; they sell the depth while the camera tracks. */
export function addForeground(b: Build): void {
  if (!b.fg) return;
  const { W, H, rng } = b;
  const u = unit(b);
  const color = mix(b.pal.near, '#000000', 0.45);
  const from = -W * 0.4;
  const to = W + b.span * 1.6 + W * 0.4;
  const items: { x: number; s: number; v: number }[] = [];
  const count = Math.max(3, Math.round((to - from) / (W * 0.42)));
  for (let i = 0; i < count; i++) items.push({ x: from + (i + rng()) * ((to - from) / count), s: 0.7 + rng() * 0.7, v: rng() });
  b.layers.push({
    depth: 1.6,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, 1.6);
      ctx.globalAlpha = e;
      ctx.fillStyle = color;
      const a = -env.scroll * 1.6 - 90;
      const z = W - env.scroll * 1.6 + 90;
      for (const it of items) {
        if (it.x < a || it.x > z) continue;
        if (b.fg === 'grass') {
          const s = 0.11 * H * it.s;
          for (let k = -3; k <= 3; k++) {
            const bx = it.x + k * 7 * u;
            const lean = (k * 0.18 + (it.v - 0.5) * 0.5) * s;
            ctx.beginPath();
            ctx.moveTo(bx - 5 * u, H + 8);
            ctx.quadraticCurveTo(bx + k * 2 * u, H - s * 0.55, bx + lean + k * 12 * u, H - s * (1 - Math.abs(k) * 0.1));
            ctx.quadraticCurveTo(bx + k * 2 * u + 4 * u, H - s * 0.5, bx + 9 * u, H + 8);
            ctx.fill();
          }
        } else {
          ctx.beginPath();
          ctx.ellipse(it.x, H + 6, 0.07 * W * it.s, 0.05 * H * it.s, 0, Math.PI, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    },
  });
}

/* ------------------------------------------------------------------ mountains */

export function buildMountains(b: Build): void {
  const { W, H, rng, noise, pal } = b;
  const u = unit(b);
  const hz = (b.sky.horizon = H * (b.portrait ? 0.6 : 0.64));
  const defs = [
    { d: 0.015, base: hz - 0.04 * H, amp: 0.3 * H, f: 1.8, rid: 1, c: mix(pal.far, pal.skyLow, 0.5), seed: rng() * 90 },
    { d: 0.05, base: hz + 0.01 * H, amp: 0.22 * H, f: 2.6, rid: 0.85, c: mix(pal.far, pal.near, 0.3), seed: rng() * 90 },
    { d: 0.14, base: hz + 0.08 * H, amp: 0.15 * H, f: 3.6, rid: 0.55, c: mix(pal.far, pal.near, 0.62), seed: rng() * 90 },
  ];
  const ridgePines = Array.from({ length: 6 }, (_, i) => ({
    x: -W * 0.1 - 0.14 * b.span + ((i + rng()) / 6) * (W * 1.3 + 0.14 * b.span),
    h: (0.05 + 0.035 * ((i * 7) % 5) * 0.3) * H,
  }));
  defs.forEach((L, idx) => {
    const y = (x: number) => {
      const n = fbm(noise, (x / W) * L.f + L.seed, 4);
      const r = lerp(n, 1 - Math.abs(2 * n - 1), L.rid);
      return L.base - L.amp * Math.pow(r, 1.3);
    };
    b.layers.push({
      depth: L.d,
      draw(ctx, env, e) {
        ctx.save();
        xform(ctx, env, L.d);
        ctx.globalAlpha = e;
        ctx.translate(0, (1 - e) * H * 0.025);
        ridge(ctx, -W * 0.08 - L.d * b.span, W * 1.08, 5, y, H + 60);
        const g = ctx.createLinearGradient(0, L.base - L.amp, 0, L.base + 0.14 * H);
        g.addColorStop(0, L.c);
        g.addColorStop(1, mix(L.c, pal.haze, 0.6));
        ctx.fillStyle = g;
        ctx.fill();
        if (idx === 2) {
          ctx.fillStyle = mix(L.c, pal.near, 0.25);
          for (const p of ridgePines) pine(ctx, p.x, y(p.x) + 4 * u, p.h, p.h * 0.42);
        }
        ctx.restore();
      },
    });
  });
  addGround(b, { base: hz + 0.26 * H, amp: 0.03 * H, f: 2.2, color: pal.near, kind: 'grass' });
  b.fg = 'grass';
}

/* ---------------------------------------------------------------------- hills */

export function buildHills(b: Build): void {
  const { W, H, rng, noise, pal, cfg } = b;
  const hz = (b.sky.horizon = H * (b.portrait ? 0.58 : 0.62));
  const defs = [
    { d: 0.02, base: hz - 0.02 * H, amp: 0.17 * H, f: 1.3, c: mix(pal.far, pal.skyLow, 0.5), seed: rng() * 90 },
    { d: 0.06, base: hz + 0.05 * H, amp: 0.12 * H, f: 1.8, c: mix(pal.far, pal.near, 0.35), seed: rng() * 90 },
    { d: 0.16, base: hz + 0.13 * H, amp: 0.09 * H, f: 2.3, c: mix(pal.far, pal.near, 0.66), seed: rng() * 90 },
  ];
  const hillTrees = Array.from({ length: 4 }, (_, i) => ({
    x: -W * 0.05 - 0.06 * b.span + ((i + rng()) / 4) * (W * 1.25 + 0.06 * b.span),
    h: (0.05 + 0.03 * rng()) * H,
  }));
  defs.forEach((L, idx) => {
    const y = (x: number) => L.base - L.amp * fbm(noise, (x / W) * L.f + L.seed, 2);
    b.layers.push({
      depth: L.d,
      draw(ctx, env, e) {
        ctx.save();
        xform(ctx, env, L.d);
        ctx.globalAlpha = e;
        ctx.translate(0, (1 - e) * H * 0.025);
        ridge(ctx, -W * 0.08 - L.d * b.span, W * 1.08, 6, y, H + 60);
        const g = ctx.createLinearGradient(0, L.base - L.amp, 0, L.base + 0.14 * H);
        g.addColorStop(0, L.c);
        g.addColorStop(1, mix(L.c, pal.haze, 0.5));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.fillStyle = mix(L.c, pal.near, 0.3);
        if (idx === 1) {
          for (const tr of hillTrees) tree(ctx, tr.x, y(tr.x) + 3, tr.h);
        }
        if (idx === 2) {
          // a small house with a lit window
          const hx = W * (0.2 + rng() * 0.5);
          const hy = y(hx) + 3;
          const hw = 0.06 * W;
          const hh = 0.035 * H;
          ctx.fillRect(hx, hy - hh, hw, hh + 4);
          ctx.beginPath();
          ctx.moveTo(hx - hw * 0.12, hy - hh);
          ctx.lineTo(hx + hw * 0.5, hy - hh * 1.75);
          ctx.lineTo(hx + hw * 1.12, hy - hh);
          ctx.fill();
          ctx.fillStyle = pal.window;
          ctx.globalAlpha = e * 0.9;
          ctx.fillRect(hx + hw * 0.56, hy - hh * 0.66, hw * 0.2, hh * 0.36);
        }
        ctx.restore();
      },
    });
  });
  addGround(b, {
    base: hz + 0.27 * H,
    amp: 0.035 * H,
    f: 2,
    color: mix(pal.near, '#2f5a2a', 0.22),
    kind: 'grass',
    flowers: !!cfg.extras.flowers || cfg.style === 'anime',
  });
  b.fg = 'grass';
}

/* --------------------------------------------------------------------- desert */

export function buildDesert(b: Build): void {
  const { W, H, rng, noise, pal, cfg } = b;
  const u = unit(b);
  const hz = (b.sky.horizon = H * (b.portrait ? 0.58 : 0.62));
  const dune = (f: number, seed: number) => (x: number) => 1 - Math.abs(2 * fbm(noise, (x / W) * f + seed, 2) - 1);
  const defs = [
    { d: 0.03, base: hz + 0.0, amp: 0.07 * H, f: 1.5, c: mix(pal.far, pal.skyLow, 0.45), seed: rng() * 90 },
    { d: 0.1, base: hz + 0.09 * H, amp: 0.09 * H, f: 2.1, c: mix(pal.far, pal.near, 0.4), seed: rng() * 90 },
    { d: 0.3, base: hz + 0.19 * H, amp: 0.085 * H, f: 2.7, c: mix(pal.far, pal.near, 0.7), seed: rng() * 90 },
  ];
  const farY = (x: number) => defs[0].base - defs[0].amp * dune(defs[0].f, defs[0].seed)(x);
  b.layers.push({
    depth: defs[0].d,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, defs[0].d);
      ctx.globalAlpha = e;
      ridge(ctx, -W * 0.08 - defs[0].d * b.span, W * 1.08, 6, farY, H + 60);
      ctx.fillStyle = defs[0].c;
      ctx.fill();
      ctx.restore();
    },
  });

  if (cfg.extras.pyramids) {
    const by = hz + 0.035 * H;
    const sunX = b.sky.sun?.x ?? W * 0.5;
    b.layers.push({
      depth: 0.04,
      draw(ctx, env, e) {
        ctx.save();
        xform(ctx, env, 0.04);
        ctx.globalAlpha = e;
        const list: [number, number][] = [
          [0.36, 0.17],
          [0.55, 0.13],
          [0.7, 0.095],
        ];
        for (const [fx, fh] of list) {
          const x = fx * W;
          const h = fh * H;
          const w = h * 1.55;
          const lit = mix(pal.far, pal.sun, 0.5);
          const dark = mix(pal.far, pal.near, 0.4);
          ctx.fillStyle = dark;
          ctx.beginPath();
          ctx.moveTo(x - w / 2, by);
          ctx.lineTo(x, by - h);
          ctx.lineTo(x + w / 2, by);
          ctx.fill();
          const side = sunX < x ? -1 : 1;
          ctx.fillStyle = lit;
          ctx.beginPath();
          ctx.moveTo(x, by - h);
          ctx.lineTo(x + (side * w) / 2, by);
          ctx.lineTo(x + side * w * 0.12, by);
          ctx.fill();
        }
        ctx.restore();
      },
    });
  }

  for (const L of defs.slice(1)) {
    const y = (x: number) => L.base - L.amp * dune(L.f, L.seed)(x);
    b.layers.push({
      depth: L.d,
      draw(ctx, env, e) {
        ctx.save();
        xform(ctx, env, L.d);
        ctx.globalAlpha = e;
        ctx.translate(0, (1 - e) * H * 0.025);
        ridge(ctx, -W * 0.1 - L.d * b.span, W * 1.1, 6, y, H + 60);
        const g = ctx.createLinearGradient(0, L.base - L.amp, 0, L.base + 0.12 * H);
        g.addColorStop(0, mix(L.c, pal.glow, 0.16));
        g.addColorStop(1, mix(L.c, pal.near, 0.4));
        ctx.fillStyle = g;
        ctx.fill();
        // sun-lit crest
        ctx.beginPath();
        for (let x = -W * 0.1 - L.d * b.span; x <= W * 1.1; x += 6) ctx.lineTo(x, y(x) + 1);
        ctx.strokeStyle = rgba(mix(L.c, pal.glow, 0.6), 0.55);
        ctx.lineWidth = 1.8 * u;
        ctx.stroke();
        ctx.restore();
      },
    });
  }
  addGround(b, { base: hz + 0.29 * H, amp: 0.03 * H, f: 1.8, color: pal.near, kind: 'sand' });
  b.fg = null;
}

/* ------------------------------------------------------------------------ sea */

export function buildSea(b: Build): void {
  const { W, H, rng, noise, pal } = b;
  const u = unit(b);
  const hz = (b.sky.horizon = H * (b.portrait ? 0.56 : 0.6));
  const seed = rng() * 90;
  b.waterY = hz + 0.07 * H;
  b.layers.push({
    depth: 0.02,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, 0.02);
      ctx.globalAlpha = e;
      ridge(ctx, -W * 0.08 - 0.02 * b.span, W * 1.08, 6, (x) => hz - 0.2 * H * Math.max(0, fbm(noise, (x / W) * 1.4 + seed, 3) - 0.44), H + 60);
      ctx.fillStyle = mix(pal.far, pal.skyLow, 0.42);
      ctx.fill();
      ctx.restore();
    },
  });
  b.layers.push({
    depth: 0.05,
    draw(ctx, env, e) {
      ctx.save();
      ctx.globalAlpha = e;
      const g = ctx.createLinearGradient(0, hz, 0, H);
      g.addColorStop(0, mix(pal.skyLow, pal.water, 0.35));
      g.addColorStop(0.35, pal.water);
      g.addColorStop(1, mix(pal.water, '#000000', 0.45));
      ctx.fillStyle = g;
      ctx.fillRect(0, hz, W, H - hz);
      const hg = ctx.createLinearGradient(0, hz - 2, 0, hz + 0.05 * H);
      hg.addColorStop(0, rgba(pal.glow, 0.5));
      hg.addColorStop(1, rgba(pal.glow, 0));
      ctx.fillStyle = hg;
      ctx.fillRect(0, hz - 2, W, 0.05 * H + 2);

      const src = b.sky.sun ?? b.sky.moon;
      if (src) {
        const col = b.sky.sun ? pal.sun : pal.moon;
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 26; i++) {
          const k = i / 26;
          const yy = hz + 3 + Math.pow(k, 1.4) * (H - hz) * 0.72;
          const wob = Math.sin(env.t * 2.2 + i * 1.7) * (2 + k * 10) * u;
          const wd = (0.02 + k * 0.2) * W * (0.55 + 0.45 * Math.sin(env.t * 1.3 + i * 2.3));
          ctx.globalAlpha = e * (1 - k * 0.75) * 0.55;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(src.x + wob, yy, Math.max(1, wd), (1.5 + k * 3) * u, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.lineCap = 'round';
      ctx.strokeStyle = pal.skyLow;
      ctx.lineWidth = Math.max(1, 1.3 * u);
      for (let i = 0; i < 46; i++) {
        const a = ((i * 0.6180339) % 1 + 1) % 1;
        const c = ((i * 0.381966) % 1 + 1) % 1;
        const d = ((i * 0.754877) % 1 + 1) % 1;
        const k = Math.pow(c, 1.6);
        const yy = hz + 6 + k * (H - hz) * 0.8;
        const xx = ((a * W * 1.2 + env.t * (6 + d * 14) * u * (0.4 + k) + env.scroll * 0.05 * (0.3 + k)) % (W * 1.2)) - W * 0.1;
        const len = (8 + d * 40) * u * (0.4 + k);
        ctx.globalAlpha = e * (0.06 + d * 0.1);
        ctx.beginPath();
        ctx.moveTo(xx, yy);
        ctx.lineTo(xx + len, yy);
        ctx.stroke();
      }
      ctx.restore();
    },
  });
  addGround(b, { base: hz + 0.33 * H, amp: 0.022 * H, f: 1.5, color: mix(pal.near, '#000000', 0.1), kind: 'sand' });
  const gy = b.ground!;
  const gi = b.layers.length - 1;
  b.layers.splice(gi, 0, {
    depth: 1,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, 1);
      ctx.globalAlpha = e * 0.5;
      const a = -env.scroll - 24;
      const z = W - env.scroll + 24;
      ridge(ctx, a, z, 6, (x) => gy(x) - (5 + 7 * (0.5 + 0.5 * Math.sin(env.t * 1.4 + x * 0.012))) * u, H + 60);
      ctx.fillStyle = rgba(pal.skyLow, 0.55);
      ctx.fill();
      ctx.restore();
    },
  });
  b.fg = null;
}

/* --------------------------------------------------------------------- forest */

export function buildForest(b: Build): void {
  const { W, H, rng, noise, pal } = b;
  const hz = (b.sky.horizon = H * (b.portrait ? 0.58 : 0.62));
  const seed = rng() * 90;
  b.layers.push({
    depth: 0.02,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, 0.02);
      ctx.globalAlpha = e;
      ridge(ctx, -W * 0.08 - 0.02 * b.span, W * 1.08, 4, (x) => hz - 0.02 * H - 0.11 * H * Math.pow(fbm(noise, (x / W) * 16 + seed, 2), 1.5), H + 60);
      const c = mix(pal.far, pal.skyLow, 0.45);
      const g = ctx.createLinearGradient(0, hz - 0.13 * H, 0, hz + 0.08 * H);
      g.addColorStop(0, c);
      g.addColorStop(1, mix(c, pal.haze, 0.7));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    },
  });
  const pines = (depth: number, base: number, n: number, hMin: number, hMax: number, color: string) => {
    const items: { x: number; h: number }[] = [];
    const from = -W * 0.15;
    const to = W * 1.15 + depth * b.span;
    for (let i = 0; i < n; i++) items.push({ x: from + ((i + rng()) / n) * (to - from), h: lerp(hMin, hMax, rng()) * H });
    const s = rng() * 90;
    b.layers.push({
      depth,
      draw(ctx, env, e) {
        ctx.save();
        xform(ctx, env, depth);
        ctx.globalAlpha = e;
        ctx.translate(0, (1 - e) * H * 0.025);
        ctx.fillStyle = color;
        // undergrowth hides the gaps between the trunks
        ridge(ctx, -W * 0.2 - depth * b.span, W * 1.2, 5, (x) => base - 0.04 * H * fbm(noise, (x / W) * 9 + s, 2), H + 60);
        ctx.fill();
        for (const it of items) pine(ctx, it.x, base - 0.012 * H, it.h, it.h * 0.36);
        ctx.restore();
      },
    });
  };
  pines(0.1, hz + 0.03 * H, 22, 0.2, 0.34, mix(pal.far, pal.near, 0.45));
  // a band of mist between the tree lines
  b.layers.push({
    depth: 0.12,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, 0.12);
      const g = ctx.createLinearGradient(0, hz - 0.03 * H, 0, hz + 0.14 * H);
      g.addColorStop(0, rgba(pal.haze, 0));
      g.addColorStop(1, rgba(pal.haze, 0.26 * e));
      ctx.fillStyle = g;
      ctx.fillRect(-W * 0.2, hz - 0.06 * H, W * 1.5, 0.2 * H);
      ctx.restore();
    },
  });
  pines(0.3, hz + 0.12 * H, 9, 0.36, 0.54, mix(pal.far, pal.near, 0.78));
  addGround(b, { base: hz + 0.24 * H, amp: 0.015 * H, f: 2, color: pal.near, kind: 'grass' });

  // big trunks right next to the lens, only while the camera is tracking something
  if (b.rate > 0.03 * W) {
    const trunks: number[] = [];
    const from = -W * 0.35;
    const to = W + b.span * 1.7 + W * 0.35;
    const n = Math.max(2, Math.round((to - from) / (W * 0.85)));
    for (let i = 0; i < n; i++) trunks.push(from + (i + 0.2 + rng() * 0.6) * ((to - from) / n));
    b.layers.push({
      depth: 1.7,
      draw(ctx, env, e) {
        ctx.save();
        xform(ctx, env, 1.7);
        ctx.globalAlpha = e;
        ctx.fillStyle = mix(pal.near, '#000000', 0.5);
        for (const tx of trunks) {
          const x = tx - env.scroll * 1.7;
          if (x < -0.2 * W || x > W * 1.2) continue;
          const w = 0.026 * W;
          const bend = (tx % 7) * 0.004 * W;
          ctx.beginPath();
          ctx.moveTo(x - w, H + 40);
          ctx.quadraticCurveTo(x - w * 0.8 + bend, H * 0.5, x - w * 0.6 + bend, -40);
          ctx.lineTo(x + w * 0.6 + bend, -40);
          ctx.quadraticCurveTo(x + w * 0.8 + bend, H * 0.5, x + w, H + 40);
          ctx.fill();
        }
        ctx.restore();
      },
    });
  }
  b.fg = 'grass';
}

/* -------------------------------------------------------------------- village */

export function buildVillage(b: Build): void {
  const { W, H, rng, noise, pal } = b;
  const u = unit(b);
  const hz = (b.sky.horizon = H * (b.portrait ? 0.48 : 0.52));
  const lit = pal.light < 0.7;
  const s1 = rng() * 90;
  const s2 = rng() * 90;
  const s3 = rng() * 90;

  // distant desert mountains with flat tops
  b.layers.push({
    depth: 0.012,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, 0.012);
      ctx.globalAlpha = e;
      ridge(
        ctx,
        -W * 0.08,
        W * 1.08,
        5,
        (x) => hz - 0.005 * H - 0.09 * H * (Math.min(fbm(noise, (x / W) * 2.4 + s1, 3) * 1.3, 0.62) / 0.62),
        H + 60,
      );
      const c = mix(pal.far, pal.skyLow, 0.5);
      const g = ctx.createLinearGradient(0, hz - 0.09 * H, 0, hz + 0.05 * H);
      g.addColorStop(0, c);
      g.addColorStop(1, mix(c, pal.haze, 0.6));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    },
  });

  // far bank: tree line, houses and a minaret
  const farHouses: { x: number; w: number; h: number }[] = [];
  for (let i = 0; i < 7; i++) farHouses.push({ x: -W * 0.05 + ((i + rng()) / 7) * W * 1.1, w: lerp(0.03, 0.06, rng()) * W, h: lerp(0.018, 0.034, rng()) * H });
  const mx = W * (0.2 + rng() * 0.6);
  b.layers.push({
    depth: 0.05,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, 0.05);
      ctx.globalAlpha = e;
      const base = hz + 0.012 * H;
      const c = mix(pal.far, pal.near, 0.5);
      ctx.fillStyle = c;
      ctx.strokeStyle = c;
      for (const h of farHouses) {
        ctx.fillRect(h.x, base - h.h, h.w, h.h + 6 * u);
        ctx.fillRect(h.x + h.w * 0.15, base - h.h * 1.18, h.w * 0.25, h.h * 0.2);
      }
      const mh = 0.085 * H;
      const mw = 0.008 * W;
      ctx.fillRect(mx, base - mh, mw, mh + 6 * u);
      ctx.beginPath();
      ctx.arc(mx + mw / 2, base - mh, mw * 0.8, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(mx + mw * 0.4, base - mh - mw * 2.6, mw * 0.2, mw * 1.9);
      ctx.beginPath();
      ctx.arc(mx + mw * 4.2, base - 0.018 * H, 0.02 * W, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(mx + mw * 1.2, base - 0.018 * H, mw * 6, 0.018 * H + 6 * u);
      ridge(ctx, -W * 0.12 - 0.05 * b.span, W * 1.12, 4, (x) => base - 0.024 * H * fbm(noise, (x / W) * 11 + s2, 2), H + 60);
      ctx.fill();
      if (lit) {
        ctx.fillStyle = pal.window;
        ctx.globalAlpha = e * 0.85;
        for (const h of farHouses) ctx.fillRect(h.x + h.w * 0.4, base - h.h * 0.62, h.w * 0.16, h.h * 0.26);
      }
      ctx.restore();
    },
  });

  // the river
  const wy0 = hz + 0.03 * H;
  const wy1 = hz + 0.15 * H;
  b.waterY = wy0 + (wy1 - wy0) * 0.45;
  b.layers.push({
    depth: 0.08,
    draw(ctx, env, e) {
      ctx.save();
      ctx.globalAlpha = e;
      const g = ctx.createLinearGradient(0, wy0, 0, wy1);
      g.addColorStop(0, mix(pal.skyLow, pal.water, 0.3));
      g.addColorStop(1, mix(pal.water, pal.near, 0.5));
      ctx.fillStyle = g;
      ctx.fillRect(0, wy0, W, wy1 - wy0 + 4);
      const src = b.sky.sun ?? b.sky.moon;
      if (src) {
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = b.sky.sun ? pal.sun : pal.moon;
        for (let i = 0; i < 16; i++) {
          const k = i / 16;
          const wob = Math.sin(env.t * 2 + i * 1.9) * (2 + k * 7) * u;
          const wd = (0.025 + k * 0.16) * W * (0.55 + 0.45 * Math.sin(env.t * 1.2 + i * 2.1));
          ctx.globalAlpha = e * (1 - k * 0.6) * 0.5;
          ctx.beginPath();
          ctx.ellipse(src.x + wob, wy0 + 3 + k * (wy1 - wy0), Math.max(1, wd), (1.4 + k * 2) * u, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.strokeStyle = pal.skyLow;
      ctx.lineWidth = Math.max(1, 1.2 * u);
      ctx.lineCap = 'round';
      for (let i = 0; i < 22; i++) {
        const a = (i * 0.6180339) % 1;
        const c = (i * 0.381966) % 1;
        const xx = ((a * W * 1.2 + env.t * (5 + c * 10) * u) % (W * 1.2)) - W * 0.1;
        ctx.globalAlpha = e * (0.06 + c * 0.1);
        ctx.beginPath();
        ctx.moveTo(xx, wy0 + 5 + c * (wy1 - wy0 - 8));
        ctx.lineTo(xx + (14 + c * 36) * u, wy0 + 5 + c * (wy1 - wy0 - 8));
        ctx.stroke();
      }
      ctx.restore();
    },
  });

  // near bank: fields, palms and houses
  const palms: { x: number; h: number; lean: number; s: number }[] = [];
  const np = 4 + Math.floor(rng() * 2);
  for (let i = 0; i < np; i++) palms.push({ x: -W * 0.2 + ((i + rng()) / np) * (W * 1.4 + 0.35 * b.span), h: lerp(0.2, 0.3, rng()) * H, lean: (rng() - 0.5) * 0.3, s: rng() * 6 });
  const houses: { x: number; w: number; h: number }[] = [];
  for (let i = 0; i < 3; i++) houses.push({ x: -W * 0.1 + ((i + rng()) / 3) * (W * 1.2 + 0.35 * b.span), w: lerp(0.07, 0.11, rng()) * W, h: lerp(0.04, 0.06, rng()) * H });
  b.layers.push({
    depth: 0.35,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, 0.35);
      ctx.globalAlpha = e;
      ctx.translate(0, (1 - e) * H * 0.025);
      const base = wy1;
      const field = mix(pal.near, '#254d23', 0.5);
      ridge(ctx, -W * 0.3, W * 1.3 + 0.35 * b.span, 5, (x) => base - 0.014 * H * fbm(noise, (x / W) * 6 + s3, 2), H + 60);
      const g = ctx.createLinearGradient(0, base - 0.02 * H, 0, base + 0.12 * H);
      g.addColorStop(0, field);
      g.addColorStop(1, mix(field, pal.near, 0.7));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.fillStyle = pal.near;
      ctx.strokeStyle = pal.near;
      for (const h of houses) {
        const hy = base - 0.004 * H;
        ctx.fillRect(h.x, hy - h.h, h.w, h.h + 8 * u);
        ctx.fillRect(h.x + h.w * 0.1, hy - h.h * 1.15, h.w * 0.24, h.h * 0.16);
        if (lit) {
          ctx.fillStyle = pal.window;
          ctx.fillRect(h.x + h.w * 0.18, hy - h.h * 0.62, h.w * 0.13, h.h * 0.26);
          ctx.fillRect(h.x + h.w * 0.62, hy - h.h * 0.62, h.w * 0.13, h.h * 0.26);
          ctx.fillStyle = pal.near;
        }
      }
      for (const p of palms) palm(ctx, p.x, base + 4 * u, p.h, p.lean, env.t, p.s);
      ctx.restore();
    },
  });

  addGround(b, { base: hz + 0.33 * H, amp: 0.012 * H, f: 1.6, color: mix(pal.near, '#3a2a1a', 0.22), kind: 'grass' });
  const perchHouse = houses.reduce((best, h) => (Math.abs(h.x + h.w / 2 - W * 0.45) < Math.abs(best.x + best.w / 2 - W * 0.45) ? h : best));
  b.perch = { x: perchHouse.x + perchHouse.w * 0.5, y: wy1 - 0.004 * H - perchHouse.h, depth: 0.35 };
  b.fg = 'grass';
}

/* ----------------------------------------------------------------------- city */

interface Win {
  x: number;
  y: number;
  w: number;
  h: number;
  on: boolean;
  cool: boolean;
  flick: number;
}

interface Bld {
  x: number;
  w: number;
  h: number;
  top: number;
  ant: boolean;
  wins: Win[];
}

function makeSkyline(
  rng: () => number,
  W: number,
  H: number,
  o: { from: number; to: number; wMin: number; wMax: number; hMin: number; hMax: number; cell: number; litP: number },
): Bld[] {
  const bld: Bld[] = [];
  let x = o.from;
  while (x < o.to) {
    const w = lerp(o.wMin, o.wMax, rng()) * W;
    const h = lerp(o.hMin, o.hMax, Math.pow(rng(), 1.7)) * H;
    const wins: Win[] = [];
    const pitch = o.cell * 1.7;
    const cols = Math.max(1, Math.floor((w - o.cell * 0.9) / pitch));
    const rows = Math.max(1, Math.floor((h - o.cell) / (o.cell * 2.1)));
    const padX = (w - cols * pitch + o.cell * 0.7) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        wins.push({
          x: x + padX + c * pitch,
          y: -h + o.cell * 1.1 + r * o.cell * 2.1,
          w: o.cell,
          h: o.cell * 1.15,
          on: rng() < o.litP,
          cool: rng() < 0.25,
          flick: rng() < 0.05 ? rng() * 10 : -1,
        });
      }
    }
    bld.push({ x, w, h, top: rng(), ant: rng() < 0.3, wins });
    x += w + (rng() < 0.2 ? rng() * 0.025 * W : 0);
  }
  return bld;
}

export function buildCity(b: Build): void {
  const { W, H, rng, pal, cfg } = b;
  const u = unit(b);
  const hz = (b.sky.horizon = H * (b.portrait ? 0.6 : 0.64));
  const tall = !!cfg.extras.skyscrapers;
  const litP = pal.light < 0.3 ? 0.5 : pal.light < 0.6 ? 0.3 : pal.light < 0.9 ? 0.12 : 0;
  const neon = !!cfg.extras.neon || (pal.light < 0.3 && rng() < 0.6);
  const pad = (depth: number) => W * 0.06 + depth * b.span;
  const street = !!cfg.extras.street;
  const layer = (depth: number, base: number, color: string, bld: Bld[], winA: number, signs = false) => {
    if (street && depth < 0.5) return; // a plain street: low houses only, no skyline
    b.layers.push({
      depth,
      draw(ctx, env, e) {
        ctx.save();
        xform(ctx, env, depth);
        ctx.globalAlpha = e;
        ctx.translate(0, (1 - e) * H * 0.025);
        ctx.fillStyle = color;
        for (const bl of bld) {
          ctx.fillRect(bl.x, base - bl.h, bl.w + 0.8, bl.h + 500);
          if (bl.top < 0.3) ctx.fillRect(bl.x + bl.w * 0.2, base - bl.h * 1.06, bl.w * 0.6, bl.h * 0.06);
          if (bl.ant) ctx.fillRect(bl.x + bl.w * 0.5 - u, base - bl.h * 1.14, 2 * u, bl.h * 0.14);
        }
        if (winA > 0) {
          ctx.globalAlpha = e * winA;
          for (const bl of bld) {
            for (const w of bl.wins) {
              let on = w.on;
              if (w.flick >= 0) on = on !== (Math.floor(env.t * 0.8 + w.flick) % 2 === 0);
              if (!on) continue;
              ctx.fillStyle = w.cool ? '#cfe6ff' : pal.window;
              ctx.fillRect(w.x, base + w.y, w.w, w.h);
            }
          }
          ctx.globalAlpha = e;
        }
        if (signs) {
          const colors = [pal.accent, '#22d3ee', '#fde047', pal.accent];
          bld.forEach((bl, i) => {
            if (i % 3 !== 0) return;
            const c = colors[(i / 3) % colors.length | 0];
            const sx = bl.x + bl.w * 0.12;
            const sy = base - bl.h * 0.78;
            ctx.save();
            ctx.shadowColor = c;
            ctx.shadowBlur = 14 * u;
            ctx.fillStyle = c;
            ctx.fillRect(sx, sy, Math.max(3 * u, bl.w * 0.12), bl.h * 0.3);
            ctx.restore();
          });
        }
        ctx.restore();
      },
    });
  };

  layer(
    0.02,
    hz - 0.01 * H,
    mix(pal.far, pal.skyLow, 0.45),
    makeSkyline(rng, W, H, { from: -pad(0.02), to: W + pad(0.02), wMin: 0.035, wMax: 0.075, hMin: tall ? 0.14 : 0.07, hMax: tall ? 0.36 : 0.2, cell: 3.2 * u, litP: litP * 0.8 }),
    0.6,
  );

  if (!street && (cfg.extras.tower || tall || rng() < 0.5)) {
    const tx = W * (0.28 + rng() * 0.44);
    b.layers.push({
      depth: 0.04,
      draw(ctx, env, e) {
        ctx.save();
        xform(ctx, env, 0.04);
        ctx.globalAlpha = e;
        ctx.fillStyle = mix(pal.far, pal.near, 0.42);
        const base = hz + 0.01 * H;
        ctx.fillRect(tx - 0.018 * W, base - 0.3 * H, 0.036 * W, 0.3 * H + 500);
        ctx.fillRect(tx - 0.011 * W, base - 0.44 * H, 0.022 * W, 0.15 * H);
        ctx.fillRect(tx - 0.005 * W, base - 0.56 * H, 0.01 * W, 0.13 * H);
        ctx.fillRect(tx - 0.0015 * W, base - 0.68 * H, 0.003 * W, 0.13 * H);
        if (Math.sin(env.t * 3) > 0.2) {
          ctx.fillStyle = '#ff4d4d';
          ctx.shadowColor = '#ff4d4d';
          ctx.shadowBlur = 10 * u;
          ctx.beginPath();
          ctx.arc(tx, base - 0.68 * H, 2.6 * u, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
    });
  }

  layer(
    0.06,
    hz + 0.04 * H,
    mix(pal.far, pal.near, 0.5),
    makeSkyline(rng, W, H, { from: -pad(0.06), to: W + pad(0.06), wMin: 0.05, wMax: 0.11, hMin: tall ? 0.26 : 0.13, hMax: tall ? 0.58 : 0.34, cell: 4.4 * u, litP }),
    0.85,
  );
  layer(
    0.16,
    hz + 0.13 * H,
    mix(pal.far, pal.near, 0.82),
    makeSkyline(rng, W, H, { from: -pad(0.16), to: W + pad(0.16), wMin: 0.07, wMax: 0.14, hMin: tall ? 0.22 : 0.15, hMax: tall ? 0.46 : 0.3, cell: 5.6 * u, litP }),
    0.95,
    neon,
  );

  const streetBase = hz + 0.27 * H;
  if (!tall) {
    // low flat-roofed houses (very Egyptian: water tanks and satellite dishes)
    const houses: { x: number; w: number; h: number; tank: boolean; dish: boolean; wins: boolean[] }[] = [];
    let hx = -pad(0.5) - W * 0.1;
    const hTo = W + pad(0.5) + W * 0.1;
    while (hx < hTo) {
      const w = lerp(0.1, 0.2, rng()) * W;
      const h = lerp(0.06, 0.11, rng()) * H;
      houses.push({ x: hx, w, h, tank: rng() < 0.5, dish: rng() < 0.45, wins: [rng() < 0.65, rng() < 0.65, rng() < 0.4] });
      hx += w + lerp(0.004, 0.05, rng()) * W;
    }
    const base = hz + 0.2 * H;
    const perchHouse = houses.reduce((best, h) => (Math.abs(h.x + h.w / 2 - W * 0.45) < Math.abs(best.x + best.w / 2 - W * 0.45) ? h : best));
    b.perch = { x: perchHouse.x + perchHouse.w * 0.5, y: base - perchHouse.h, depth: 0.5 };
    b.layers.push({
      depth: 0.5,
      draw(ctx, env, e) {
        ctx.save();
        xform(ctx, env, 0.5);
        ctx.globalAlpha = e;
        ctx.translate(0, (1 - e) * H * 0.03);
        ctx.fillStyle = pal.near;
        ctx.strokeStyle = pal.near;
        ctx.lineWidth = Math.max(1, 1.6 * u);
        for (const h of houses) {
          ctx.fillRect(h.x, base - h.h, h.w + 0.8, h.h + 500);
          if (h.tank) {
            ctx.fillRect(h.x + h.w * 0.14, base - h.h - 0.016 * H, h.w * 0.16, 0.012 * H);
            ctx.fillRect(h.x + h.w * 0.15, base - h.h - 0.005 * H, 1.5 * u, 0.006 * H);
            ctx.fillRect(h.x + h.w * 0.28, base - h.h - 0.005 * H, 1.5 * u, 0.006 * H);
          }
          if (h.dish) {
            ctx.beginPath();
            ctx.arc(h.x + h.w * 0.72, base - h.h - 0.01 * H, 0.008 * W, Math.PI * 0.9, Math.PI * 1.9);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(h.x + h.w * 0.72, base - h.h);
            ctx.lineTo(h.x + h.w * 0.72, base - h.h - 0.01 * H);
            ctx.stroke();
          }
        }
        if (litP > 0) {
          ctx.fillStyle = pal.window;
          ctx.globalAlpha = e * 0.92;
          for (const h of houses) {
            h.wins.forEach((on, i) => {
              if (on) ctx.fillRect(h.x + h.w * (0.16 + i * 0.28), base - h.h * 0.66, 0.014 * W, 0.018 * H);
            });
          }
        }
        ctx.restore();
      },
    });
  }

  addGround(b, { base: streetBase, amp: 0, f: 1, color: mix(pal.near, '#000000', 0.12), kind: 'street' });

  // street lamps on the plane the subject walks on
  const posts: number[] = [];
  for (let x = -W * 0.3; x < W + b.span + W * 0.3; x += W * 0.46) posts.push(x + rng() * W * 0.08);
  b.layers.push({
    depth: 1,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, 1);
      ctx.globalAlpha = e;
      const a = -env.scroll - W * 0.2;
      const z = W - env.scroll + W * 0.2;
      const night = pal.light < 0.5;
      for (const px of posts) {
        if (px < a || px > z) continue;
        const top = streetBase - 0.2 * H;
        ctx.fillStyle = pal.near;
        ctx.fillRect(px - 1.6 * u, top, 3.2 * u, 0.2 * H + 4);
        ctx.fillRect(px - 0.03 * W, top, 0.03 * W, 2.6 * u);
        ctx.fillRect(px - 0.036 * W, top, 0.014 * W, 4 * u);
        if (night) {
          const lx = px - 0.029 * W;
          const ly = top + 5 * u;
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 0.11 * H);
          g.addColorStop(0, rgba(pal.window, 0.55 * e));
          g.addColorStop(1, rgba(pal.window, 0));
          ctx.fillStyle = g;
          ctx.fillRect(lx - 0.11 * H, ly - 0.11 * H, 0.22 * H, 0.22 * H);
          const pg = ctx.createRadialGradient(lx, streetBase + 0.02 * H, 0, lx, streetBase + 0.02 * H, 0.12 * W);
          pg.addColorStop(0, rgba(pal.window, 0.22 * e));
          pg.addColorStop(1, rgba(pal.window, 0));
          ctx.fillStyle = pg;
          ctx.save();
          ctx.translate(0, streetBase + 0.02 * H);
          ctx.scale(1, 0.22);
          ctx.translate(0, -(streetBase + 0.02 * H));
          ctx.fillRect(lx - 0.12 * W, streetBase + 0.02 * H - 0.12 * W, 0.24 * W, 0.24 * W);
          ctx.restore();
          ctx.restore();
          ctx.fillStyle = '#fff6d8';
          ctx.fillRect(px - 0.034 * W, top + 3 * u, 0.01 * W, 3 * u);
        }
      }
      ctx.restore();
    },
  });
  b.fg = null;
}

/* --------------------------------------------------------------------- street */

/** A plain street: the city builder with only its low houses and street lamps. */
export function buildStreet(b: Build): void {
  b.cfg.extras.street = true;
  buildCity(b);
}

/* ---------------------------------------------------------------------- space */

export function buildSpace(b: Build): void {
  const { W, H, rng, noise, pal } = b;
  const hz = (b.sky.horizon = H * 0.72);
  const s = rng() * 90;
  b.layers.push({
    depth: 0.04,
    draw(ctx, env, e) {
      ctx.save();
      xform(ctx, env, 0.04);
      ctx.globalAlpha = e;
      ridge(ctx, -W * 0.1 - 0.04 * b.span, W * 1.1, 5, (x) => hz - 0.07 * H * (1 - Math.abs(2 * fbm(noise, (x / W) * 2.6 + s, 3) - 1)), H + 60);
      ctx.fillStyle = mix(pal.far, pal.skyLow, 0.3);
      ctx.fill();
      ctx.restore();
    },
  });
  addGround(b, { base: H * 0.85, amp: 0.02 * H, f: 2, color: pal.near, kind: 'rock' });
  b.perch = { x: W * 0.42, y: b.ground!(W * 0.42), depth: 1 };
  b.fg = 'rock';
}

/* ------------------------------------------------------------------- subjects */

/** Camera travel so that feet never slide: stride length × step frequency. */
export function motionFor(cfg: SceneConfig, W: number, H: number): Motion {
  const aspect = W / H;
  const personH = H * (0.19 + 0.09 * clamp((aspect - 0.56) / 1.22));
  const pan = 0.012 * W;
  let walker: Motion['walker'] = null;
  let car = false;
  for (const s of cfg.subjects) {
    if (s.id === 'car') car = true;
    if (walker || s.action === 'sit') continue;
    if (s.id === 'person') {
      const h = personH * (s.child ? 0.74 : 1);
      if (s.action === 'run') walker = { kind: 'person', action: 'run', h, freq: 2.6 };
      else if (s.action === 'walk') walker = { kind: 'person', action: 'walk', h, freq: 1.75 };
    } else if (s.id === 'robot' && s.action !== 'stand') {
      walker = { kind: 'robot', action: 'walk', h: personH * 1.05, freq: 1.4 };
    } else if (s.id === 'cat' || s.id === 'dog' || s.id === 'horse' || s.id === 'camel') {
      const rel = { cat: 0.3, dog: 0.42, horse: 0.72, camel: 0.78 }[s.id];
      const leg = { cat: 0.52, dog: 0.58, horse: 0.95, camel: 1.05 }[s.id];
      const h = rel * personH;
      const freq = { cat: 2.4, dog: 2.2, horse: 1.6, camel: 1.3 }[s.id];
      walker = { kind: s.id, action: s.action === 'stand' ? 'stand' : 'walk', h, freq: (2 * Math.sin(0.36) * leg * h * freq) / h };
    }
  }
  let rate = pan;
  if (walker) {
    if (walker.kind === 'person') rate = (walker.action === 'run' ? 2 * Math.sin(0.8) * 0.5 * walker.h : 0.407 * walker.h) * walker.freq;
    else if (walker.kind === 'robot') rate = 0.3 * walker.h * walker.freq;
    else rate = walker.h * walker.freq;
  } else if (car) {
    rate = 0.2 * W;
  }
  return { rate, walker, car };
}

export function addSubjects(b: Build, m: Motion): void {
  const { W, H, pal, cfg } = b;
  const u = unit(b);
  const ground = b.ground;
  const night = pal.light < 0.5;
  // at night a slightly lighter figure keeps the subject readable against dark buildings
  const color = night ? mix(pal.near, pal.haze, 0.22) : pal.near;
  const side = mix(color, pal.haze, 0.18);
  const ANIMAL = { cat: { rel: 0.3, hz: 2.4 }, dog: { rel: 0.42, hz: 2.2 }, horse: { rel: 0.72, hz: 1.6 }, camel: { rel: 0.78, hz: 1.3 } } as const;

  if (m.walker && ground) {
    const wk = m.walker;
    const stepHz = wk.kind === 'cat' || wk.kind === 'dog' || wk.kind === 'horse' || wk.kind === 'camel' ? ANIMAL[wk.kind].hz : wk.freq;
    b.layers.push({
      depth: 1,
      draw(ctx, env, e) {
        ctx.save();
        xform(ctx, env, 1);
        ctx.globalAlpha = e;
        const xw = W * 0.58 - env.scroll;
        const ph = env.t * stepHz * Math.PI;
        const act = wk.action === 'run' ? 'run' : wk.action === 'stand' ? 'stand' : 'walk';
        // the main walker first, then any companions walking beside it
        let slot = 0;
        for (const s of cfg.subjects) {
          if (s.action === 'sit') continue;
          if (s.id === 'person' || s.id === 'robot') {
            const px = xw - slot * wk.h * 0.6;
            drawHero(ctx, px, ground(px), wk.h * (s.child ? 0.74 : 1), ph, act, slot === 0 ? color : side, -1, s, env.t);
            slot++;
          } else if (s.id === 'cat' || s.id === 'dog' || s.id === 'horse' || s.id === 'camel') {
            const a = ANIMAL[s.id];
            const px = xw - slot * wk.h * 0.6 - (slot === 0 ? 0 : wk.h * 0.25);
            drawQuad(ctx, px, ground(px), a.rel * wk.h, (ph * a.hz) / stepHz, s.id, slot === 0 ? color : side, -1, env.t);
            slot++;
          }
        }
        if (slot === 0 && (wk.kind === 'cat' || wk.kind === 'dog' || wk.kind === 'horse' || wk.kind === 'camel')) drawQuad(ctx, xw, ground(xw), wk.h, wk.action === 'stand' ? 0 : ph, wk.kind, color, -1, env.t);
        ctx.restore();
      },
    });
  }

  for (const s of cfg.subjects) {
    if ((s.id === 'cat' || s.id === 'dog') && s.action === 'sit') {
      const p = b.perch ?? (ground ? { x: W * 0.5, y: ground(W * 0.5), depth: 1 } : null);
      if (!p) continue;
      const size = (s.id === 'cat' ? 0.085 : 0.1) * H * Math.pow(p.depth, 0.6);
      b.layers.push({
        depth: p.depth,
        draw(ctx, env, e) {
          ctx.save();
          xform(ctx, env, p.depth);
          ctx.globalAlpha = e;
          drawPetSit(ctx, p.x, p.y + 2 * u, size, s.id as 'cat' | 'dog', color, 1, env.t);
          ctx.restore();
        },
      });
    } else if (s.id === 'person' && !m.walker && ground) {
      // standing / dancing in place
      const aspect = W / H;
      const h = H * (0.19 + 0.09 * clamp((aspect - 0.56) / 1.22)) * (s.child ? 0.74 : 1);
      const act = s.action === 'dance' ? 'dance' : s.action === 'run' ? 'run' : 'stand';
      b.layers.push({
        depth: 1,
        draw(ctx, env, e) {
          ctx.save();
          xform(ctx, env, 1);
          ctx.globalAlpha = e;
          const xw = W * 0.56 - env.scroll;
          const ph = act === 'dance' ? env.t * 6.4 : act === 'run' ? env.t * 6 : 0;
          drawHero(ctx, xw, ground(xw), h, ph, act, color, -1, s, env.t);
          ctx.restore();
        },
      });
    } else if (s.id === 'car' && ground) {
      const cw = Math.min(0.38 * W, 0.38 * H);
      b.layers.push({
        depth: 1,
        draw(ctx, env, e) {
          ctx.save();
          xform(ctx, env, 1);
          ctx.globalAlpha = e;
          const xw = W * 0.56 - env.scroll;
          drawCar(ctx, xw, ground(xw) + 2 * u, cw, env.t, color, -1, night);
          ctx.restore();
        },
      });
    } else if (s.id === 'boat') {
      const y = b.waterY ?? b.sky.horizon + 0.06 * H;
      const sz = 0.13 * H;
      b.layers.push({
        depth: 0.1,
        draw(ctx, env, e) {
          ctx.save();
          xform(ctx, env, 0.1);
          ctx.globalAlpha = e;
          const x = W * (0.78 - 0.03 * env.t);
          drawBoat(ctx, x, y + sz * 0.5, sz, env.t, color, -1, true);
          drawBoat(ctx, x, y, sz, env.t, color, -1);
          ctx.restore();
        },
      });
    } else if (s.id === 'birds') {
      b.layers.push({
        depth: 0.03,
        draw(ctx, env, e) {
          ctx.save();
          xform(ctx, env, 0.03);
          ctx.globalAlpha = e;
          drawBirds(ctx, W * (0.82 - 0.035 * env.t), H * 0.2 + Math.sin(env.t * 0.6) * 4 * u, 7, 0.09 * W, env.t, mix(color, pal.far, 0.35), 8 * u);
          ctx.restore();
        },
      });
    } else if (s.id === 'plane') {
      b.layers.push({
        depth: 0.03,
        draw(ctx, env, e) {
          ctx.save();
          xform(ctx, env, 0.03);
          ctx.globalAlpha = e;
          drawPlane(ctx, W * (0.98 - 0.075 * env.t), H * 0.16, 9 * u, env.t, mix(color, pal.far, 0.3), -1);
          ctx.restore();
        },
      });
    } else if (s.id === 'balloon') {
      b.layers.push({
        depth: 0.05,
        draw(ctx, env, e) {
          ctx.save();
          xform(ctx, env, 0.05);
          ctx.globalAlpha = e;
          drawBalloon(ctx, W * (0.3 + 0.012 * env.t), H * (0.3 - 0.008 * env.t), 0.075 * H, env.t, pal.accent, mix(pal.accent, '#ffffff', 0.6), color);
          ctx.restore();
        },
      });
    } else if (s.id === 'rocket') {
      b.layers.push({
        depth: 0.06,
        draw(ctx, env, e) {
          ctx.save();
          xform(ctx, env, 0.06);
          ctx.globalAlpha = e;
          drawRocket(ctx, W * 0.3, H * (0.66 - 0.05 * env.t), 0.07 * H, env.t, mix(color, '#cfd8ff', 0.25));
          ctx.restore();
        },
      });
    } else if (s.id === 'lanterns') {
      b.layers.push({
        depth: 1.3,
        draw(ctx, env, e) {
          ctx.save();
          xform(ctx, env, 1.3);
          drawLanterns(ctx, W, H, env.t, pal.window, e);
          ctx.restore();
        },
      });
    } else if (s.id === 'fire' && ground) {
      b.layers.push({
        depth: 1,
        draw(ctx, env, e) {
          ctx.save();
          xform(ctx, env, 1);
          const xw = W * 0.36 - env.scroll;
          drawFire(ctx, xw, ground(xw) + 3 * u, 0.035 * H, env.t, e);
          ctx.restore();
        },
      });
    }
  }
}
