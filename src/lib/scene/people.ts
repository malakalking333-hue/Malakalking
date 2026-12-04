import type { ActionId, Ctx, Look, Subject } from './types';
import { rr } from './subjects';

/** Blocky walking robot with a blinking eye. */
export function drawRobot(ctx: Ctx, x: number, y: number, h: number, ph: number, color: string, dir: number, t: number): void {
  const A = 0.3;
  const leg = 0.4 * h;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.lineWidth = 0.06 * h;
  for (const s of [0, 1]) {
    const th = A * Math.sin(ph + s * Math.PI);
    const sx = (s ? 0.06 : -0.06) * h;
    ctx.beginPath();
    ctx.moveTo(sx, -leg);
    ctx.lineTo(sx + Math.sin(th) * leg, -leg + Math.cos(th) * leg);
    ctx.stroke();
  }

  rr(ctx, -0.15 * h, -0.84 * h, 0.3 * h, 0.44 * h, 0.035 * h);
  ctx.fill();

  ctx.lineWidth = 0.045 * h;
  for (const s of [0, 1]) {
    const a = -A * 0.8 * Math.sin(ph + s * Math.PI);
    const sx = (s ? 0.17 : -0.17) * h;
    ctx.beginPath();
    ctx.moveTo(sx, -0.78 * h);
    ctx.lineTo(sx + Math.sin(a) * 0.2 * h, -0.78 * h + Math.cos(a) * 0.2 * h);
    ctx.stroke();
  }

  ctx.lineWidth = 0.04 * h;
  ctx.beginPath();
  ctx.moveTo(0, -0.84 * h);
  ctx.lineTo(0, -0.9 * h);
  ctx.stroke();
  rr(ctx, -0.11 * h, -1.08 * h, 0.22 * h, 0.19 * h, 0.03 * h);
  ctx.fill();

  ctx.lineWidth = 0.02 * h;
  ctx.beginPath();
  ctx.moveTo(0, -1.08 * h);
  ctx.lineTo(0, -1.18 * h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -1.2 * h, 0.02 * h, 0, Math.PI * 2);
  ctx.fill();

  const blink = Math.sin(t * 2.5) > 0.95 ? 0.3 : 1;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(0.05 * h, -0.99 * h, 0.028 * h, 0.028 * h * blink, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-0.03 * h, -0.7 * h, 0.06 * h, 0.03 * h);
  ctx.restore();
}

/** Walking human silhouette in the given look: gender, age, outfit, avatar head. */
export function drawPersonLook(
  ctx: Ctx,
  x: number,
  y: number,
  h: number,
  ph: number,
  action: ActionId,
  color: string,
  dir: number,
  child: boolean,
  look?: Look,
): void {
  const run = action === 'run';
  const dance = action === 'dance';
  const still = action === 'stand' || action === 'sit';
  const elder = look?.age === 'elder';
  const teen = look?.age === 'teen';
  const female = look?.gender === 'f';
  const robe = look?.outfit === 'thobe' || look?.outfit === 'galabeya';
  const princess = look?.outfit === 'princess';
  const astro = look?.outfit === 'astronaut';
  const suit = look?.outfit === 'suit';
  const A = run ? 0.8 : dance ? 0.22 : still ? 0 : elder ? 0.3 : 0.42;
  const thigh = 0.25 * h;
  const shin = 0.25 * h;
  const hipY = -0.5 * h;
  const shY = -0.82 * h;
  const lean = run ? 0.07 * h : dance ? Math.sin(ph * 0.5) * 0.05 * h : elder ? -0.06 * h : 0.02 * h;

  const legs = [0, 1].map((s) => {
    const p = ph + s * Math.PI;
    const th = A * Math.sin(p) + (run ? 0.15 : 0);
    const knee = (run ? 1.35 : 0.8) * Math.pow(Math.max(0, Math.cos(p)), 1.3) + (dance ? 0.22 + 0.22 * Math.sin(p) : 0.05);
    const kx = Math.sin(th) * thigh;
    const ky = hipY + Math.cos(th) * thigh;
    const sa = th - knee;
    return { kx, ky, fx: kx + Math.sin(sa) * shin, fy: ky + Math.cos(sa) * shin, sa };
  });
  const low = Math.max(legs[0].fy, legs[1].fy);

  ctx.save();
  ctx.translate(x + (dance ? Math.sin(ph * 0.5) * 0.03 * h : 0), y - low);
  ctx.scale(dir, 1);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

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

  if (robe || princess || female) {
    const top = robe ? shY + 0.05 * h : hipY - 0.02 * h;
    const bottom = robe || princess ? -0.02 * h : -0.2 * h;
    const wTop = robe ? 0.09 * h : 0.07 * h;
    const wBot = princess ? 0.2 * h : robe ? 0.13 * h : 0.1 * h;
    ctx.beginPath();
    ctx.moveTo(-wTop, top);
    ctx.lineTo(wTop, top);
    ctx.lineTo(wBot, bottom);
    ctx.lineTo(-wBot, bottom);
    ctx.closePath();
    ctx.fill();
  }

  ctx.lineWidth = suit ? 0.13 * h : 0.105 * h;
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(lean, shY);
  ctx.stroke();

  let handX = 0;
  let handY = 0;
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
    handX = ex + Math.sin(a2) * 0.16 * h;
    handY = ey + Math.cos(a2) * 0.16 * h;
  }

  if (elder) {
    ctx.lineWidth = 0.03 * h;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(handX + 0.02 * h, 0);
    ctx.stroke();
  }
  if (astro) {
    rr(ctx, -0.17 * h, shY + 0.02 * h, 0.1 * h, 0.22 * h, 0.02 * h);
    ctx.fill();
  }

  const hr = (child ? 0.076 : 0.064) * h * (look?.headScale ?? 1) * (teen ? 0.95 : 1);
  const hx = lean + 0.012 * h;
  const hy = shY - 0.105 * h;
  if (female) {
    ctx.beginPath();
    ctx.arc(hx - hr * 0.55, hy + hr * 0.25, hr * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, Math.PI * 2);
  ctx.fill();
  if (princess) {
    ctx.beginPath();
    for (const k of [-0.6, 0, 0.6]) {
      ctx.moveTo(hx + (k - 0.25) * hr, hy - hr * 0.9);
      ctx.lineTo(hx + k * hr, hy - hr * 1.9);
      ctx.lineTo(hx + (k + 0.25) * hr, hy - hr * 0.9);
    }
    ctx.fill();
  }
  if (astro) {
    ctx.lineWidth = hr * 0.28;
    ctx.beginPath();
    ctx.arc(hx, hy, hr * 1.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(hx + hr * 0.3, hy - hr * 0.3, hr * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  if (look?.outfit === 'thobe') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(hx, hy, hr * 0.98, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw any character subject (person with its look, or a robot). */
export function drawHero(ctx: Ctx, x: number, y: number, h: number, ph: number, action: ActionId, color: string, dir: number, s: Subject, t = 0): void {
  if (s.id === 'robot') {
    drawRobot(ctx, x, y, h * 1.08, ph * 0.8, color, dir, t);
    return;
  }
  drawPersonLook(ctx, x, y, h, ph, action, color, dir, !!s.child, s.look);
}
