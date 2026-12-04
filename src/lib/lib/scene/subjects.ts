import type { ActionId, Ctx } from './types';
import { mix, rgba } from './util';

/** Rounded-rectangle path (kept manual for broad browser support). */
export function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

/**
 * Side-view human silhouette. (x, y) is the ground contact point, `h` the height,
 * `ph` the walk-cycle phase (π per step) and `dir` the facing (-1 = left).
 */
export function drawPerson(
  ctx: Ctx,
  x: number,
  y: number,
  h: number,
  ph: number,
  action: ActionId,
  color: string,
  dir: number,
  child = false,
): void {
  const run = action === 'run';
  const dance = action === 'dance';
  const still = action === 'stand' || action === 'sit';
  const A = run ? 0.8 : dance ? 0.22 : still ? 0 : 0.42;
  const thigh = 0.25 * h;
  const shin = 0.25 * h;
  const hipY = -0.5 * h;
  const shY = -0.82 * h;
  const lean = run ? 0.07 * h : dance ? Math.sin(ph * 0.5) * 0.05 * h : 0.02 * h;

  const legs = [0, 1].map((s) => {
    const p = ph + s * Math.PI;
    const th = A * Math.sin(p) + (run ? 0.15 : 0);
    const knee = (run ? 1.35 : 0.8) * Math.pow(Math.max(0, Math.cos(p)), 1.3) + (dance ? 0.22 + 0.22 * Math.sin(p) : 0.05);
    const kx = Math.sin(th) * thigh;
    const ky = hipY + Math.cos(th) * thigh;
    const sa = th - knee;
    const fx = kx + Math.sin(sa) * shin;
    const fy = ky + Math.cos(sa) * shin;
    return { kx, ky, fx, fy, sa };
  });
  const low = Math.max(legs[0].fy, legs[1].fy);

  ctx.save();
  ctx.translate(x + (dance ? Math.sin(ph * 0.5) * 0.03 * h : 0), y - low);
  ctx.scale(dir, 1);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // legs
  ctx.lineWidth = 0.062 * h;
  for (const l of legs) {
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(l.kx, l.ky);
    ctx.lineTo(l.fx, l.fy);
    ctx.stroke();
    ctx.lineWidth = 0.042 * h;
    ctx.beginPath();
    ctx.moveTo(l.fx, l.fy);
    ctx.lineTo(l.fx + 0.055 * h * Math.cos(l.sa), l.fy - 0.055 * h * Math.sin(l.sa));
    ctx.stroke();
    ctx.lineWidth = 0.062 * h;
  }

  // torso
  ctx.lineWidth = 0.105 * h;
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(lean, shY);
  ctx.stroke();

  // arms
  ctx.lineWidth = 0.046 * h;
  for (const s of [0, 1]) {
    const p = ph + s * Math.PI;
    let a1: number;
    let a2: number;
    if (dance) {
      a1 = 2.5 + 0.45 * Math.sin(p * 0.5);
      a2 = a1 + 0.5;
    } else if (run) {
      a1 = -A * 0.9 * Math.sin(p);
      a2 = a1 + 1.2;
    } else if (still) {
      a1 = 0.06;
      a2 = 0.12;
    } else {
      a1 = -A * 0.85 * Math.sin(p);
      a2 = a1 + 0.3;
    }
    const sx = lean;
    const sy = shY + 0.03 * h;
    const ex = sx + Math.sin(a1) * 0.17 * h;
    const ey = sy + Math.cos(a1) * 0.17 * h;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(ex + Math.sin(a2) * 0.16 * h, ey + Math.cos(a2) * 0.16 * h);
    ctx.stroke();
  }

  // head
  ctx.beginPath();
  ctx.arc(lean + 0.012 * h, shY - 0.105 * h, (child ? 0.076 : 0.064) * h, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

type QuadKind = 'cat' | 'dog' | 'horse' | 'camel';

interface Quad {
  L: number;
  T: number;
  leg: number;
  neck: number;
  neckA: number;
  head: number;
  snout: number;
  ear: 'point' | 'flop' | 'small';
  tail: 'long' | 'short' | 'flow' | 'thin';
  hump: number;
  lw: number;
}

const QUADS: Record<QuadKind, Quad> = {
  cat: { L: 1.15, T: 0.4, leg: 0.52, neck: 0.3, neckA: 0.95, head: 0.21, snout: 0.07, ear: 'point', tail: 'long', hump: 0, lw: 0.1 },
  dog: { L: 1.25, T: 0.48, leg: 0.58, neck: 0.36, neckA: 0.9, head: 0.24, snout: 0.17, ear: 'flop', tail: 'short', hump: 0, lw: 0.12 },
  horse: { L: 1.55, T: 0.58, leg: 0.95, neck: 0.78, neckA: 0.95, head: 0.2, snout: 0.26, ear: 'small', tail: 'flow', hump: 0, lw: 0.13 },
  camel: { L: 1.5, T: 0.6, leg: 1.05, neck: 0.98, neckA: 1.15, head: 0.17, snout: 0.2, ear: 'small', tail: 'thin', hump: 0.3, lw: 0.115 },
};

/** Walking quadruped silhouette; `s` is the shoulder height. */
export function drawQuad(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  ph: number,
  kind: QuadKind,
  color: string,
  dir: number,
  t: number,
): void {
  const q = QUADS[kind];
  const A = 0.36;
  const up = q.leg * 0.52 * s;
  const lo = q.leg * 0.48 * s;
  const legTop = -q.leg * s - q.T * 0.25 * s;
  const legs = [
    { x: q.L * 0.34, p: ph, front: true },
    { x: -q.L * 0.36, p: ph + Math.PI, front: false },
    { x: q.L * 0.27, p: ph + Math.PI, front: true },
    { x: -q.L * 0.29, p: ph, front: false },
  ].map((l) => {
    const th = A * Math.sin(l.p);
    const bend = 0.7 * Math.pow(Math.max(0, Math.cos(l.p)), 1.3) + 0.05;
    const a2 = l.front ? th - bend : th + bend;
    const kx = l.x * s + Math.sin(th) * up;
    const ky = -q.leg * s + Math.cos(th) * up;
    return { lx: l.x * s, kx, ky, fx: kx + Math.sin(a2) * lo, fy: ky + Math.cos(a2) * lo };
  });
  const low = Math.max(...legs.map((l) => l.fy));

  ctx.save();
  ctx.translate(x, y - low);
  ctx.scale(dir, 1);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.lineWidth = q.lw * s;
  for (const l of legs) {
    ctx.beginPath();
    ctx.moveTo(l.lx, legTop);
    ctx.lineTo(l.kx, l.ky);
    ctx.lineTo(l.fx, l.fy);
    ctx.stroke();
  }

  rr(ctx, (-q.L / 2) * s, -(q.leg + q.T) * s, q.L * s, q.T * s, (q.T / 2) * s);
  ctx.fill();
  if (q.hump) {
    ctx.beginPath();
    ctx.ellipse(-0.05 * s, -(q.leg + q.T) * s, q.L * 0.22 * s, q.hump * s, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // neck + head
  const nx = (q.L / 2 - q.T * 0.22) * s;
  const ny = -(q.leg + q.T * 0.72) * s;
  const hx = nx + Math.cos(q.neckA) * q.neck * s;
  const hy = ny - Math.sin(q.neckA) * q.neck * s;
  ctx.lineWidth = q.T * 0.62 * s;
  ctx.beginPath();
  ctx.moveTo(nx, ny);
  ctx.lineTo(hx, hy);
  ctx.stroke();

  const hr = q.head * s;
  const cx = hx + hr * 0.25;
  const cy = hy - hr * 0.15;
  ctx.beginPath();
  ctx.arc(cx, cy, hr, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = hr * 0.95;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + q.snout * s, cy + q.snout * 0.3 * s);
  ctx.stroke();

  if (q.ear === 'point') {
    for (const k of [-0.55, 0.2]) {
      ctx.beginPath();
      ctx.moveTo(cx + k * hr, cy - hr * 0.7);
      ctx.lineTo(cx + (k + 0.15) * hr, cy - hr * 1.85);
      ctx.lineTo(cx + (k + 0.6) * hr, cy - hr * 0.8);
      ctx.fill();
    }
  } else if (q.ear === 'flop') {
    ctx.beginPath();
    ctx.ellipse(cx - hr * 0.55, cy + hr * 0.2, hr * 0.36, hr * 0.78, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - hr * 0.5, cy - hr * 0.75);
    ctx.lineTo(cx - hr * 0.25, cy - hr * 1.6);
    ctx.lineTo(cx + hr * 0.1, cy - hr * 0.85);
    ctx.fill();
  }

  // tail
  const tx = (-q.L / 2 + 0.04) * s;
  const ty = -(q.leg + q.T * 0.78) * s;
  const sway = Math.sin(t * 2.2);
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  if (q.tail === 'long') {
    ctx.lineWidth = 0.075 * s;
    ctx.bezierCurveTo(tx - 0.36 * s, ty - 0.08 * s, tx - 0.46 * s + sway * 0.08 * s, ty - 0.55 * s, tx - 0.28 * s + sway * 0.14 * s, ty - 0.86 * s);
  } else if (q.tail === 'short') {
    ctx.lineWidth = 0.085 * s;
    const wag = Math.sin(t * 10);
    ctx.quadraticCurveTo(tx - 0.22 * s, ty - 0.08 * s, tx - 0.3 * s + wag * 0.08 * s, ty - 0.4 * s);
  } else if (q.tail === 'flow') {
    ctx.lineWidth = 0.14 * s;
    ctx.bezierCurveTo(tx - 0.3 * s, ty + 0.02 * s, tx - 0.4 * s + sway * 0.04 * s, ty + 0.35 * s, tx - 0.36 * s + sway * 0.06 * s, ty + 0.66 * s);
  } else {
    ctx.lineWidth = 0.05 * s;
    ctx.quadraticCurveTo(tx - 0.14 * s, ty + 0.1 * s, tx - 0.16 * s + sway * 0.04 * s, ty + 0.42 * s);
  }
  ctx.stroke();
  ctx.restore();
}

/** Sitting cat / dog silhouette. `s` is the total height. */
export function drawPetSit(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  kind: 'cat' | 'dog',
  color: string,
  dir: number,
  t: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(-0.42 * s, 0);
  ctx.bezierCurveTo(-0.52 * s, -0.45 * s, -0.2 * s, -0.85 * s, 0.05 * s, -0.98 * s);
  ctx.lineTo(0.22 * s, -0.95 * s);
  ctx.bezierCurveTo(0.3 * s, -0.6 * s, 0.42 * s, -0.3 * s, 0.36 * s, 0);
  ctx.closePath();
  ctx.fill();

  const hx = 0.18 * s;
  const hy = -1.12 * s;
  const r = 0.24 * s;
  ctx.beginPath();
  ctx.arc(hx, hy, r, 0, Math.PI * 2);
  ctx.fill();
  if (kind === 'cat') {
    for (const k of [-0.6, 0.25]) {
      ctx.beginPath();
      ctx.moveTo(hx + k * r, hy - r * 0.65);
      ctx.lineTo(hx + (k + 0.18) * r, hy - r * 1.75);
      ctx.lineTo(hx + (k + 0.62) * r, hy - r * 0.75);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(hx - r * 0.55, hy + r * 0.25, r * 0.36, r * 0.78, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = r * 0.9;
    ctx.beginPath();
    ctx.moveTo(hx + r * 0.3, hy + r * 0.2);
    ctx.lineTo(hx + r * 1.05, hy + r * 0.5);
    ctx.stroke();
  }

  ctx.lineWidth = 0.11 * s;
  ctx.beginPath();
  ctx.moveTo(0.2 * s, -0.5 * s);
  ctx.lineTo(0.25 * s, -0.03 * s);
  ctx.stroke();

  const sway = Math.sin(t * 1.8);
  ctx.lineWidth = 0.085 * s;
  ctx.beginPath();
  ctx.moveTo(-0.36 * s, -0.07 * s);
  ctx.bezierCurveTo(-0.72 * s, -0.02 * s, -0.78 * s, -0.36 * s, -0.6 * s + sway * 0.07 * s, -0.52 * s + sway * 0.04 * s);
  ctx.stroke();
  ctx.restore();
}

export function drawCar(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  t: number,
  color: string,
  dir: number,
  night: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (night) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createLinearGradient(w * 0.5, 0, w * 1.7, 0);
    g.addColorStop(0, 'rgba(255,240,200,0.5)');
    g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(w * 0.48, -w * 0.25);
    ctx.lineTo(w * 1.7, -w * 0.44);
    ctx.lineTo(w * 1.7, w * 0.02);
    ctx.lineTo(w * 0.48, -w * 0.17);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, -w * 0.13);
  ctx.lineTo(-w * 0.5, -w * 0.3);
  ctx.quadraticCurveTo(-w * 0.47, -w * 0.34, -w * 0.36, -w * 0.35);
  ctx.lineTo(-w * 0.22, -w * 0.5);
  ctx.quadraticCurveTo(-w * 0.05, -w * 0.54, w * 0.12, -w * 0.5);
  ctx.lineTo(w * 0.3, -w * 0.35);
  ctx.quadraticCurveTo(w * 0.47, -w * 0.33, w * 0.5, -w * 0.27);
  ctx.lineTo(w * 0.5, -w * 0.13);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.19, -w * 0.37);
  ctx.lineTo(-w * 0.1, -w * 0.47);
  ctx.lineTo(w * 0.1, -w * 0.47);
  ctx.lineTo(w * 0.22, -w * 0.37);
  ctx.closePath();
  ctx.fill();

  for (const wx of [-w * 0.3, w * 0.3]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(wx, -w * 0.105, w * 0.105, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.arc(wx + Math.cos(t * 9) * w * 0.02, -w * 0.105 + Math.sin(t * 9) * w * 0.02, w * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,70,70,0.95)';
  ctx.fillRect(-w * 0.5, -w * 0.29, w * 0.022, w * 0.05);
  ctx.fillStyle = 'rgba(255,245,210,0.95)';
  ctx.fillRect(w * 0.478, -w * 0.27, w * 0.022, w * 0.045);
  ctx.restore();
}

/** Sail boat (felucca-style lateen sail). */
export function drawBoat(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  t: number,
  color: string,
  dir: number,
  reflect = false,
): void {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.6) * s * 0.012);
  ctx.rotate(Math.sin(t * 1.1) * 0.02);
  if (reflect) {
    ctx.scale(dir, -0.55);
    ctx.globalAlpha *= 0.22;
  } else {
    ctx.scale(dir, 1);
  }
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.5 * s, -0.1 * s);
  ctx.lineTo(0.55 * s, -0.14 * s);
  ctx.quadraticCurveTo(0.42 * s, 0.08 * s, 0.3 * s, 0.08 * s);
  ctx.lineTo(-0.38 * s, 0.08 * s);
  ctx.quadraticCurveTo(-0.48 * s, 0.04 * s, -0.5 * s, -0.1 * s);
  ctx.fill();
  ctx.lineWidth = 0.028 * s;
  ctx.beginPath();
  ctx.moveTo(0.02 * s, -0.12 * s);
  ctx.lineTo(0.02 * s, -1.05 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0.04 * s, -1.08 * s);
  ctx.quadraticCurveTo(0.5 * s, -0.6 * s, 0.44 * s, -0.2 * s);
  ctx.lineTo(-0.26 * s, -0.2 * s);
  ctx.quadraticCurveTo(-0.1 * s, -0.7 * s, 0.04 * s, -1.08 * s);
  ctx.fill();
  ctx.restore();
}

export function drawBirds(
  ctx: Ctx,
  x: number,
  y: number,
  n: number,
  spread: number,
  t: number,
  color: string,
  size: number,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, size * 0.16);
  for (let i = 0; i < n; i++) {
    const a = i * 2.399;
    const r = Math.sqrt((i + 0.5) / n) * spread;
    const bx = x + Math.cos(a) * r * 1.5;
    const by = y + Math.sin(a) * r * 0.55;
    const f = Math.sin(t * 6.5 + i * 1.7);
    const s = size * (0.7 + (0.5 * ((i * 37) % 10)) / 10);
    ctx.beginPath();
    ctx.moveTo(bx - s, by - s * 0.45 * f);
    ctx.quadraticCurveTo(bx - s * 0.45, by - s * 0.55 * f - s * 0.15, bx, by);
    ctx.quadraticCurveTo(bx + s * 0.45, by - s * 0.55 * f - s * 0.15, bx + s, by - s * 0.45 * f);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPlane(ctx: Ctx, x: number, y: number, s: number, t: number, color: string, dir: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const g = ctx.createLinearGradient(-s * 9, 0, -s, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(255,255,255,0.34)');
  ctx.strokeStyle = g;
  ctx.lineWidth = s * 0.16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 9, s * 0.02);
  ctx.lineTo(-s, 0);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, s, s * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.1, 0);
  ctx.lineTo(-s * 0.45, -s * 0.75);
  ctx.lineTo(-s * 0.25, -s * 0.75);
  ctx.lineTo(s * 0.2, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.8, 0);
  ctx.lineTo(-s * 1.05, -s * 0.32);
  ctx.lineTo(-s * 0.92, -s * 0.32);
  ctx.lineTo(-s * 0.65, 0);
  ctx.fill();
  if (Math.sin(t * 5) > 0.6) {
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath();
    ctx.arc(s * 0.1, s * 0.08, s * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBalloon(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  t: number,
  c1: string,
  c2: string,
  basket: string,
): void {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 0.7) * s * 0.03);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.62);
  ctx.bezierCurveTo(-s * 0.62, s * 0.1, -s * 0.55, -s * 0.62, 0, -s * 0.62);
  ctx.bezierCurveTo(s * 0.55, -s * 0.62, s * 0.62, s * 0.1, 0, s * 0.62);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = c1;
  ctx.fillRect(-s, -s, s * 2, s * 2);
  ctx.fillStyle = c2;
  for (const k of [-0.36, 0, 0.36]) {
    ctx.beginPath();
    ctx.ellipse(k * s, 0, s * 0.11, s * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const g = ctx.createLinearGradient(-s * 0.6, 0, s * 0.6, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.25)');
  g.addColorStop(0.5, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = g;
  ctx.fillRect(-s, -s, s * 2, s * 2);
  ctx.restore();
  ctx.strokeStyle = basket;
  ctx.lineWidth = Math.max(1, s * 0.012);
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, s * 0.6);
  ctx.lineTo(-s * 0.08, s * 0.82);
  ctx.moveTo(s * 0.12, s * 0.6);
  ctx.lineTo(s * 0.08, s * 0.82);
  ctx.stroke();
  ctx.fillStyle = basket;
  ctx.fillRect(-s * 0.1, s * 0.82, s * 0.2, s * 0.13);
  ctx.restore();
}

/** A string of glowing lanterns hanging across the top of the frame. */
export function drawLanterns(ctx: Ctx, W: number, H: number, t: number, glow: string, e: number): void {
  const n = 6;
  const y0 = H * 0.06;
  const sag = H * 0.045;
  const s = H * 0.034;
  ctx.save();
  ctx.globalAlpha *= e;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = Math.max(1, H / 700);
  ctx.beginPath();
  ctx.moveTo(-10, y0);
  ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W + 10, y0);
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const x = u * W;
    const y = y0 + 4 * sag * u * (1 - u);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 1.3 + i * 1.1) * 0.09);
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(0, s * 1.1, 0, 0, s * 1.1, s * 3.4);
    g.addColorStop(0, rgba(glow, 0.55));
    g.addColorStop(1, rgba(glow, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-s * 3.4, s * 1.1 - s * 3.4, s * 6.8, s * 6.8);
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#0b0705';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, s * 0.3);
    ctx.stroke();
    ctx.fillStyle = mix(glow, '#ff5a2a', 0.3);
    ctx.beginPath();
    ctx.moveTo(-s * 0.35, s * 0.35);
    ctx.lineTo(s * 0.35, s * 0.35);
    ctx.lineTo(s * 0.55, s * 0.7);
    ctx.lineTo(s * 0.55, s * 1.5);
    ctx.lineTo(s * 0.3, s * 1.85);
    ctx.lineTo(-s * 0.3, s * 1.85);
    ctx.lineTo(-s * 0.55, s * 1.5);
    ctx.lineTo(-s * 0.55, s * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,246,205,0.9)';
    ctx.beginPath();
    ctx.ellipse(0, s * 1.1, s * 0.24, s * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#140c06';
    ctx.fillRect(-s * 0.4, s * 0.25, s * 0.8, s * 0.14);
    ctx.fillRect(-s * 0.34, s * 1.8, s * 0.68, s * 0.1);
    ctx.restore();
  }
  ctx.restore();
}

export function drawFire(ctx: Ctx, x: number, y: number, s: number, t: number, e: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= e;
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(0, -s * 0.5, 0, 0, -s * 0.5, s * 4);
  g.addColorStop(0, 'rgba(255,150,50,0.55)');
  g.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-s * 4, -s * 4.5, s * 8, s * 8);
  ctx.globalCompositeOperation = 'source-over';
  const f1 = Math.sin(t * 9) * s * 0.08;
  const f2 = Math.sin(t * 13 + 1) * s * 0.12;
  const flame = (c: string, k: number, hgt: number) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-s * k, 0);
    ctx.bezierCurveTo(-s * k * 1.2, -s * hgt * 0.5, -s * k * 0.2 + f1, -s * hgt * 0.8, f2, -s * hgt);
    ctx.bezierCurveTo(s * k * 0.3 + f1, -s * hgt * 0.7, s * k * 1.2, -s * hgt * 0.45, s * k, 0);
    ctx.closePath();
    ctx.fill();
  };
  flame('#ff6a1a', 0.55, 1.25 + Math.sin(t * 11) * 0.12);
  flame('#ffb02e', 0.38, 0.85 + Math.sin(t * 14 + 2) * 0.1);
  flame('#fff1b8', 0.2, 0.5);
  ctx.fillStyle = '#120a06';
  ctx.fillRect(-s * 0.7, -s * 0.06, s * 1.4, s * 0.14);
  ctx.restore();
}

export function drawRocket(ctx: Ctx, x: number, y: number, s: number, t: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  const fl = 1 + Math.sin(t * 30) * 0.12;
  const g = ctx.createLinearGradient(0, s * 0.6, 0, s * 0.6 + s * 1.3 * fl);
  g.addColorStop(0, 'rgba(255,240,180,0.95)');
  g.addColorStop(0.4, 'rgba(255,140,40,0.7)');
  g.addColorStop(1, 'rgba(255,60,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-s * 0.18, s * 0.6);
  ctx.quadraticCurveTo(0, s * 0.6 + s * 1.6 * fl, s * 0.18, s * 0.6);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.bezierCurveTo(s * 0.34, -s * 0.5, s * 0.3, s * 0.3, s * 0.22, s * 0.62);
  ctx.lineTo(-s * 0.22, s * 0.62);
  ctx.bezierCurveTo(-s * 0.3, s * 0.3, -s * 0.34, -s * 0.5, 0, -s);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.22, s * 0.2);
  ctx.lineTo(-s * 0.55, s * 0.75);
  ctx.lineTo(-s * 0.22, s * 0.62);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(s * 0.22, s * 0.2);
  ctx.lineTo(s * 0.55, s * 0.75);
  ctx.lineTo(s * 0.22, s * 0.62);
  ctx.fill();
  ctx.fillStyle = 'rgba(180,220,255,0.85)';
  ctx.beginPath();
  ctx.arc(0, -s * 0.3, s * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
