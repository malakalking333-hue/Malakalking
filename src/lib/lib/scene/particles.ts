import type { Ctx, Env } from './types';
import type { Palette } from './palette';
import { rgba } from './util';

export type ParticleKind = 'rain' | 'snow' | 'fireflies' | 'petals' | 'dust' | 'sparkles' | 'fog';

export interface Particles {
  kind: ParticleKind;
  n: number;
  seeds: Float32Array;
}

/** Stateless particles: positions are a pure function of time, so loops stay seamless. */
export function makeParticles(kind: ParticleKind, n: number, rng: () => number): Particles {
  const seeds = new Float32Array(n * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = rng();
  return { kind, n, seeds };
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

export function drawParticles(ctx: Ctx, env: Env, p: Particles, pal: Palette, e: number): void {
  if (e <= 0) return;
  const { W, H, t } = env;
  const u = Math.min(W, H) / 720;
  const s = p.seeds;
  ctx.save();
  switch (p.kind) {
    case 'rain': {
      ctx.globalAlpha = e;
      ctx.strokeStyle = 'rgba(205,222,255,0.4)';
      ctx.lineWidth = Math.max(1, 1.3 * u);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < p.n; i++) {
        const a = s[i * 4];
        const b = s[i * 4 + 1];
        const c = s[i * 4 + 2];
        const y = ((b * H + t * (1.25 + c * 0.8) * H) % (H * 1.15)) - H * 0.08;
        const x = a * W * 1.25 - y * 0.2;
        const len = (16 + c * 18) * u;
        ctx.moveTo(x, y);
        ctx.lineTo(x - len * 0.2, y + len);
      }
      ctx.stroke();
      break;
    }
    case 'snow': {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < p.n; i++) {
        const a = s[i * 4];
        const b = s[i * 4 + 1];
        const c = s[i * 4 + 2];
        const d = s[i * 4 + 3];
        const y = ((b * H + t * (0.06 + c * 0.1) * H) % (H + 20)) - 10;
        const x = (a * W + Math.sin(t * (0.6 + d) + d * 20) * 18 * u + t * 10 * u + W) % W;
        ctx.globalAlpha = e * (0.45 + d * 0.5);
        ctx.beginPath();
        ctx.arc(x, y, (1 + c * 2.4) * u, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'fireflies': {
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < p.n; i++) {
        const a = s[i * 4];
        const b = s[i * 4 + 1];
        const c = s[i * 4 + 2];
        const d = s[i * 4 + 3];
        const x = a * W + Math.sin(t * (0.3 + c * 0.5) + d * 30) * 36 * u;
        const y = H * (0.45 + b * 0.45) + Math.cos(t * (0.25 + d * 0.4) + c * 30) * 22 * u;
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * (1.4 + c * 1.6) + d * 40), 2);
        const r = (5 + c * 7) * u;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(230,255,150,${(0.9 * pulse * e).toFixed(3)})`);
        g.addColorStop(1, 'rgba(230,255,150,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      break;
    }
    case 'petals': {
      for (let i = 0; i < p.n; i++) {
        const a = s[i * 4];
        const b = s[i * 4 + 1];
        const c = s[i * 4 + 2];
        const d = s[i * 4 + 3];
        const x = ((a * W + t * (18 + c * 30) * u) % (W + 40)) - 20;
        const y = ((b * H + t * (22 + d * 34) * u + Math.sin(t * 1.3 + d * 20) * 10 * u) % (H + 40)) - 20;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * (1 + c * 1.5) + d * 20);
        ctx.globalAlpha = e * (0.55 + c * 0.4);
        ctx.fillStyle = d > 0.5 ? '#ffd1e6' : '#fff4f8';
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.6 * u, 2.4 * u, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'dust': {
      ctx.globalAlpha = e;
      ctx.strokeStyle = rgba(pal.glow, 0.16);
      ctx.lineWidth = 1.2 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < p.n; i++) {
        const a = s[i * 4];
        const b = s[i * 4 + 1];
        const c = s[i * 4 + 2];
        const d = s[i * 4 + 3];
        const x = ((a * W * 1.3 + t * (60 + c * 120) * u) % (W * 1.3)) - W * 0.15;
        const y = H * (0.5 + b * 0.45);
        const len = (30 + d * 70) * u;
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y - len * 0.04);
      }
      ctx.stroke();
      break;
    }
    case 'sparkles': {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < p.n; i++) {
        const a = s[i * 4];
        const b = s[i * 4 + 1];
        const c = s[i * 4 + 2];
        const d = s[i * 4 + 3];
        const tw = Math.pow(Math.max(0, Math.sin(t * (1.2 + c * 2) + d * 30)), 3);
        if (tw < 0.02) continue;
        ctx.globalAlpha = e * tw;
        sparkle(ctx, a * W, Math.pow(b, 1.2) * H * 0.55, (2.5 + c * 4) * u);
      }
      break;
    }
    case 'fog': {
      for (let i = 0; i < 6; i++) {
        const a = s[i * 4];
        const b = s[i * 4 + 1];
        const c = s[i * 4 + 2];
        const w = W * (0.7 + c * 0.6);
        const h = H * 0.11;
        const span = W * 1.6 + w;
        let x = (a * W * 1.6 + t * (8 + c * 14) * u + env.scroll * 0.4) % span;
        if (x < 0) x += span;
        x -= w;
        const y = H * (0.42 + b * 0.42);
        const cx = x + w / 2;
        const g = ctx.createRadialGradient(cx, y, 0, cx, y, w / 2);
        g.addColorStop(0, rgba(pal.haze, 0.24 * e));
        g.addColorStop(1, rgba(pal.haze, 0));
        ctx.fillStyle = g;
        ctx.save();
        ctx.translate(0, y);
        ctx.scale(1, h / (w / 2));
        ctx.translate(0, -y);
        ctx.fillRect(x, y - w / 2, w, w);
        ctx.restore();
      }
      break;
    }
  }
  ctx.restore();
}
