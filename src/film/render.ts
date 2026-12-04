import { buildScene, drawSceneAt, type Scene } from '../lib/scene/engine';
import type { Env } from '../lib/scene/types';
import { clamp, easeInOut } from '../lib/scene/util';
import { filmTitle } from './script';
import type { FilmProject, FilterId, Shot } from './types';

const TRANSITION = 0.7;
const FILTERS: Record<FilterId, string> = {
  none: 'none',
  warm: 'sepia(0.28) saturate(1.25)',
  cool: 'hue-rotate(12deg) saturate(0.9) brightness(0.95)',
  noir: 'grayscale(1) contrast(1.3) brightness(0.9)',
  vivid: 'saturate(1.7) contrast(1.12)',
  bw: 'grayscale(1) contrast(1.1)',
};
const TINT: Partial<Record<FilterId, string>> = { warm: 'rgba(255,140,40,0.18)', cool: 'rgba(20,120,160,0.18)' };

export interface FrameOpts {
  /** Free accounts carry the site name on the video. */
  siteWatermark: boolean;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > max && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

/** Draws any moment of a film: shots, transitions, captions, filters and watermark. */
export class FilmRenderer {
  private scenes = new Map<string, Scene>();
  private a = document.createElement('canvas');
  private b = document.createElement('canvas');

  constructor(readonly project: FilmProject) {}

  private scene(shot: Shot, W: number, H: number): Scene {
    let s = this.scenes.get(shot.id);
    if (!s || s.W !== W || s.H !== H) {
      s = buildScene(shot.cfg, W, H, shot.duration, false);
      this.scenes.set(shot.id, s);
    }
    return s;
  }

  at(t: number): { shot: Shot; index: number; local: number; start: number } {
    const shots = this.project.shots.filter((s) => s.enabled);
    let acc = 0;
    for (let i = 0; i < shots.length; i++) {
      const d = shots[i].duration;
      if (t < acc + d || i === shots.length - 1) return { shot: shots[i], index: i, local: Math.min(d - 0.001, Math.max(0, t - acc)), start: acc };
      acc += d;
    }
    return { shot: shots[0], index: 0, local: 0, start: 0 };
  }

  private fit(c: HTMLCanvasElement, W: number, H: number): CanvasRenderingContext2D {
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    const ctx = c.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('canvas');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    return ctx;
  }

  draw(ctx: CanvasRenderingContext2D, t: number, o: FrameOpts): void {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const p = this.project;
    const s = p.settings;
    const all = p.shots;
    const cur = this.at(t);
    const realIndex = all.indexOf(cur.shot);
    const prev = realIndex > 0 ? all[realIndex - 1] : null;
    const buf = this.fit(this.a, W, H);
    buf.fillStyle = '#000000';
    buf.fillRect(0, 0, W, H);
    this.drawShot(buf, cur.shot, cur.local);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.filter = FILTERS[s.filter];
    ctx.globalCompositeOperation = 'source-over';
    const trans = cur.shot.transition === 'cut' || !prev || cur.start === 0 ? 1 : clamp(cur.local / TRANSITION);
    if (trans < 1 && cur.shot.transition === 'dissolve' && prev) {
      const under = this.fit(this.b, W, H);
      under.fillStyle = '#000000';
      under.fillRect(0, 0, W, H);
      this.drawShot(under, prev, Math.max(0, prev.duration - 0.02));
      ctx.drawImage(this.b, 0, 0);
      ctx.globalAlpha = easeInOut(trans);
      ctx.drawImage(this.a, 0, 0);
      ctx.globalAlpha = 1;
    } else {
      ctx.drawImage(this.a, 0, 0);
    }
    ctx.filter = 'none';
    const tint = TINT[s.filter];
    if (tint) {
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    if (trans < 1 && cur.shot.transition === 'fade') {
      ctx.fillStyle = `rgba(0,0,0,${(1 - easeInOut(trans)).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    const left = p.duration - t;
    if (left < 0.8) {
      ctx.fillStyle = `rgba(0,0,0,${(1 - clamp(left / 0.8)).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (s.captions && cur.shot.kind === 'scene' && cur.shot.text) this.caption(ctx, cur.shot.text, s.captionColor, s.captionSize, W, H);
    this.watermark(ctx, o, s.watermark, W, H);
  }

  private drawShot(ctx: CanvasRenderingContext2D, shot: Shot, local: number): void {
    if (shot.kind !== 'scene') {
      this.card(ctx, shot);
      return;
    }
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const s = this.project.settings;
    const scene = this.scene(shot, W, H);
    const p = clamp(local / Math.max(0.1, shot.duration));
    const z = clamp(s.zoom, 0, 0.6);
    const zoom = shot.camera === 'zoom-in' ? 1 + z * easeInOut(p) : shot.camera === 'zoom-out' ? 1 + z * (1 - easeInOut(p)) : 1;
    const scroll = shot.camera === 'drift' ? Math.min(W, 40 * local) : scene.rate * local;
    const env: Env = { W, H, t: local, scroll, zoom, reveal: 1 };
    drawSceneAt(ctx, scene, env, 1, false);
  }

  private card(ctx: CanvasRenderingContext2D, shot: Shot): void {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const s = this.project.settings;
    const u = Math.min(W, H) / 720;
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
    g.addColorStop(0, '#1b1230');
    g.addColorStop(1, '#050506');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    if (shot.kind === 'title') {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = `700 ${Math.round(18 * u)}px Cairo, "Segoe UI", sans-serif`;
      ctx.fillText(s.type === 'series' ? `مسلسل · الحلقة ${this.project.episode}` : 'فيلم', W / 2, H * 0.36);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(38 * u)}px Cairo, "Segoe UI", sans-serif`;
      const lines = wrap(ctx, filmTitle(s), W * 0.82);
      lines.forEach((l, i) => ctx.fillText(l, W / 2, H * 0.48 + (i - (lines.length - 1) / 2) * 46 * u));
      ctx.fillStyle = '#ffd84a';
      ctx.font = `700 ${Math.round(18 * u)}px Cairo, "Segoe UI", sans-serif`;
      ctx.fillText('خطوة جديدة في حياتك malakalking', W / 2, H * 0.66);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(44 * u)}px Cairo, "Segoe UI", sans-serif`;
      ctx.fillText(s.end.trim() || 'النهاية', W / 2, H * 0.5);
    }
    ctx.direction = 'ltr';
  }

  private caption(ctx: CanvasRenderingContext2D, text: string, color: string, size: 'sm' | 'md' | 'lg', W: number, H: number): void {
    const px = Math.max(13, Math.round(H * (size === 'sm' ? 0.03 : size === 'md' ? 0.04 : 0.052)));
    ctx.save();
    ctx.font = `700 ${px}px Cairo, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr';
    const lines = wrap(ctx, text, W * 0.86);
    const lh = px * 1.35;
    const bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + px * 1.6;
    const bh = lines.length * lh + px * 0.8;
    const y = H - bh * 0.5 - H * 0.07;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(W / 2 - bw / 2, y - bh / 2, bw, bh, px * 0.6);
    else ctx.rect(W / 2 - bw / 2, y - bh / 2, bw, bh);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = px * 0.3;
    lines.forEach((l, i) => ctx.fillText(l, W / 2, y - ((lines.length - 1) * lh) / 2 + i * lh));
    ctx.restore();
  }

  private watermark(ctx: CanvasRenderingContext2D, o: FrameOpts, name: string, W: number, H: number): void {
    const u = Math.min(W, H) / 720;
    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.font = `800 ${Math.round(18 * u)}px Cairo, "Segoe UI", sans-serif`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 6 * u;
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    if (o.siteWatermark) ctx.fillText('malakalking', 18 * u, H - 16 * u);
    if (name.trim()) {
      ctx.textAlign = 'right';
      ctx.fillText(name.trim(), W - 18 * u, H - 16 * u);
    }
    ctx.restore();
  }
}
