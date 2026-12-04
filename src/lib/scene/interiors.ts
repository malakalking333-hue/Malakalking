import { addGround, type Build } from './terrains';
import { fbm, mix, rgba } from './util';
import { rr } from './subjects';

const LOOPS = [[0, -0.72, 0.26], [-0.2, -0.56, 0.2], [0.2, -0.58, 0.2], [0.05, -0.9, 0.18]] as const;

/** Inside a home: wall, window with the sky of the chosen time, door, lamp, floor. */
export function buildRoom(b: Build): void {
  const { W, H, pal, rng } = b;
  const u = Math.min(W, H) / 720;
  const floorY = H * 0.72;
  b.sky.horizon = H * 0.5;
  const wall = mix('#b98f6a', pal.haze, 0.25);
  const dark = mix(wall, '#000000', 0.55);
  const night = pal.light < 0.5;

  b.layers.push({
    depth: 0,
    draw(ctx, _env, e) {
      ctx.save();
      ctx.globalAlpha = e;
      const g = ctx.createLinearGradient(0, 0, 0, floorY);
      g.addColorStop(0, mix(wall, '#000000', 0.35));
      g.addColorStop(1, mix(wall, '#000000', 0.1));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, floorY);

      const wx = W * 0.1;
      const wy = H * 0.15;
      const ww = W * 0.36;
      const wh = H * 0.3;
      const sg = ctx.createLinearGradient(0, wy, 0, wy + wh);
      sg.addColorStop(0, pal.skyTop);
      sg.addColorStop(0.6, pal.skyMid);
      sg.addColorStop(1, pal.skyLow);
      ctx.fillStyle = sg;
      ctx.fillRect(wx, wy, ww, wh);
      const src = b.sky.sun ?? b.sky.moon;
      if (src) {
        ctx.fillStyle = b.sky.sun ? pal.sun : pal.moon;
        ctx.beginPath();
        ctx.arc(wx + ww * 0.68, wy + wh * 0.38, wh * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = dark;
      ctx.lineWidth = 5 * u;
      ctx.strokeRect(wx, wy, ww, wh);
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.moveTo(wx, wy + wh / 2);
      ctx.lineTo(wx + ww, wy + wh / 2);
      ctx.stroke();
      ctx.fillStyle = mix('#8a2b3a', '#000000', 0.35);
      ctx.fillRect(wx - W * 0.03, wy - H * 0.02, W * 0.035, wh + H * 0.04);
      ctx.fillRect(wx + ww - W * 0.005, wy - H * 0.02, W * 0.035, wh + H * 0.04);

      ctx.strokeStyle = dark;
      ctx.lineWidth = 3 * u;
      ctx.strokeRect(W * 0.6, H * 0.2, W * 0.17, H * 0.12);
      ctx.fillStyle = mix(pal.far, '#000000', 0.2);
      ctx.fillRect(W * 0.61, H * 0.21, W * 0.15, H * 0.1);

      ctx.fillStyle = dark;
      ctx.fillRect(W * 0.84, floorY - H * 0.36, W * 0.1, H * 0.36);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(W * 0.86, floorY - H * 0.17, 3 * u, 0, Math.PI * 2);
      ctx.fill();

      if (night) {
        const lx = W * 0.5;
        const ly = H * 0.1;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, H * 0.4);
        lg.addColorStop(0, rgba(pal.window, 0.45));
        lg.addColorStop(1, rgba(pal.window, 0));
        ctx.fillStyle = lg;
        ctx.fillRect(lx - H * 0.4, ly - H * 0.4, H * 0.8, H * 0.8);
        ctx.restore();
        ctx.fillStyle = '#fff3d6';
        ctx.beginPath();
        ctx.moveTo(lx - W * 0.03, ly);
        ctx.lineTo(lx + W * 0.03, ly);
        ctx.lineTo(lx + W * 0.02, ly - H * 0.03);
        ctx.lineTo(lx - W * 0.02, ly - H * 0.03);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = dark;
        ctx.lineWidth = 2 * u;
        ctx.beginPath();
        ctx.moveTo(lx, ly - H * 0.03);
        ctx.lineTo(lx, 0);
        ctx.stroke();
      }

      const fg = ctx.createLinearGradient(0, floorY, 0, H);
      fg.addColorStop(0, mix('#6b4a2e', '#000000', 0.2));
      fg.addColorStop(1, mix('#2e1d10', '#000000', 0.2));
      ctx.fillStyle = fg;
      ctx.fillRect(0, floorY, W, H - floorY);
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 1 * u;
      for (let i = 1; i < 9; i++) {
        const y = floorY + Math.pow(i / 9, 1.7) * (H - floorY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.restore();
    },
  });

  // furniture the characters walk past, on the same floor line
  const items: { x: number; k: number }[] = [];
  for (let x = -W * 0.3; x < W + b.span + W * 0.3; x += W * (0.55 + rng() * 0.3)) items.push({ x, k: items.length % 3 });
  const col = mix('#2a1a0e', '#000000', 0.3);
  const y0 = H * 0.86;
  b.layers.push({
    depth: 1,
    draw(ctx, env, e) {
      ctx.save();
      ctx.globalAlpha = e;
      ctx.fillStyle = col;
      ctx.strokeStyle = col;
      ctx.lineWidth = 4 * u;
      const a = -env.scroll - W * 0.2;
      const z = W - env.scroll + W * 0.2;
      for (const it of items) {
        const x = it.x - env.scroll;
        if (x < a || x > z) continue;
        if (it.k === 0) {
          ctx.fillRect(x - 0.08 * W, y0 - 0.12 * H, 0.16 * W, 0.015 * H);
          ctx.fillRect(x - 0.07 * W, y0 - 0.11 * H, 0.012 * W, 0.11 * H);
          ctx.fillRect(x + 0.06 * W, y0 - 0.11 * H, 0.012 * W, 0.11 * H);
          rr(ctx, x - 0.02 * W, y0 - 0.19 * H, 0.04 * W, 0.07 * H, 0.01 * W);
          ctx.fill();
        } else if (it.k === 1) {
          ctx.beginPath();
          ctx.moveTo(x - 0.035 * W, y0);
          ctx.lineTo(x + 0.035 * W, y0);
          ctx.lineTo(x + 0.025 * W, y0 - 0.08 * H);
          ctx.lineTo(x - 0.025 * W, y0 - 0.08 * H);
          ctx.closePath();
          ctx.fill();
          for (const [dx, dy, r] of [
            [0, -0.17, 0.05],
            [-0.04, -0.13, 0.04],
            [0.04, -0.14, 0.04],
          ]) {
            ctx.beginPath();
            ctx.ellipse(x + dx * W, y0 + dy * H, r * W, r * W * 1.4, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillRect(x - 0.04 * W, y0 - 0.07 * H, 0.08 * W, 0.012 * H);
          ctx.fillRect(x + 0.03 * W, y0 - 0.16 * H, 0.012 * W, 0.1 * H);
          ctx.fillRect(x - 0.035 * W, y0 - 0.06 * H, 0.01 * W, 0.06 * H);
          ctx.fillRect(x + 0.03 * W, y0 - 0.06 * H, 0.01 * W, 0.06 * H);
        }
      }
      ctx.restore();
    },
  });

  addGround(b, { base: y0, amp: 0, f: 1, color: mix('#3a2616', '#000000', 0.35), kind: 'sand' });
  b.fg = null;
}

/** A school building with lit windows, a flagpole and a playground. */
export function buildSchool(b: Build): void {
  const { W, H, rng, noise, pal, cfg } = b;
  const u = Math.min(W, H) / 720;
  const hz = (b.sky.horizon = H * (b.portrait ? 0.56 : 0.6));
  const s1 = rng() * 90;
  const lit = pal.light < 0.7;
  const cols = b.portrait ? 6 : 9;

  b.layers.push({
    depth: 0.03,
    draw(ctx, _env, e) {
      ctx.save();
      ctx.globalAlpha = e;
      ctx.fillStyle = mix(pal.far, pal.skyLow, 0.4);
      ctx.beginPath();
      ctx.moveTo(-W * 0.1, hz + 0.02 * H);
      for (let x = -W * 0.1; x <= W * 1.1; x += 6) ctx.lineTo(x, hz - 0.05 * H * fbm(noise, (x / W) * 14 + s1, 2) - 0.005 * H);
      ctx.lineTo(W * 1.1, hz + 0.02 * H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
  });

  const on: boolean[] = [];
  for (let i = 0; i < cols * 2; i++) on.push(rng() < 0.7);
  b.layers.push({
    depth: 0.12,
    draw(ctx, env, e) {
      ctx.save();
      ctx.globalAlpha = e;
      const base = hz + 0.06 * H;
      const bw = W * 0.9;
      const bx = W * 0.05;
      const bh = H * 0.24;
      const c = mix(pal.far, pal.near, 0.45);
      ctx.fillStyle = c;
      ctx.fillRect(bx, base - bh, bw, bh + 0.02 * H);
      ctx.fillStyle = mix(c, '#000000', 0.3);
      ctx.fillRect(bx - W * 0.01, base - bh - H * 0.012, bw + W * 0.02, H * 0.012);
      const pw = bw / cols;
      const wh = H * 0.045;
      const ww = pw * 0.5;
      const mid = Math.floor(cols / 2);
      for (let r = 0; r < 2; r++)
        for (let k = 0; k < cols; k++) {
          if (r === 0 && k === mid) continue;
          ctx.fillStyle = lit ? (on[r * cols + k] ? pal.window : mix(c, '#000000', 0.3)) : mix(c, pal.skyLow, 0.5);
          ctx.fillRect(bx + pw * (k + 0.25), base - bh + H * (0.04 + r * 0.1), ww, wh);
        }
      const dx = bx + pw * mid + pw * 0.25;
      ctx.fillStyle = mix(c, '#000000', 0.5);
      ctx.fillRect(dx, base - H * 0.09, ww, H * 0.09);
      ctx.fillStyle = mix(c, '#000000', 0.25);
      ctx.fillRect(dx - ww * 0.3, base - H * 0.008, ww * 1.6, H * 0.012);
      ctx.fillStyle = mix(c, '#ffffff', 0.6);
      ctx.beginPath();
      ctx.arc(bx + bw / 2, base - bh - H * 0.03, H * 0.02, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mix(c, '#000000', 0.35);
      ctx.fillRect(bx + bw * 0.3, base - bh - H * 0.005, bw * 0.4, H * 0.03);
      const fx = bx + bw * 0.92;
      ctx.strokeStyle = mix(c, '#000000', 0.4);
      ctx.lineWidth = 2 * u;
      ctx.beginPath();
      ctx.moveTo(fx, base);
      ctx.lineTo(fx, base - bh - H * 0.12);
      ctx.stroke();
      ctx.fillStyle = pal.accent;
      const wave = Math.sin(env.t * 3) * 0.004 * H;
      ctx.beginPath();
      ctx.moveTo(fx, base - bh - H * 0.12);
      ctx.lineTo(fx + W * 0.06, base - bh - H * 0.1 + wave);
      ctx.lineTo(fx, base - bh - H * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
  });

  const trees = [-W * 0.02, W * 0.98, W * 1.4, W * 1.9];
  b.layers.push({
    depth: 0.3,
    draw(ctx, env, e) {
      ctx.save();
      ctx.globalAlpha = e;
      ctx.fillStyle = mix(pal.near, pal.far, 0.3);
      const base = hz + 0.14 * H;
      const h = H * 0.16;
      for (const tx of trees) {
        const x = tx - env.scroll * 0.3;
        ctx.fillRect(x - h * 0.035, base - h * 0.5, h * 0.07, h * 0.52);
        ctx.beginPath();
        for (const [dx, dy, r] of LOOPS) {
          ctx.moveTo(x + (dx + r) * h, base + dy * h);
          ctx.arc(x + dx * h, base + dy * h, r * h, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.restore();
    },
  });

  addGround(b, { base: hz + 0.3 * H, amp: 0.025 * H, f: 2, color: mix(pal.near, '#2f5a2a', 0.25), kind: 'grass', flowers: cfg.style === 'anime' });
  b.fg = 'grass';
}
