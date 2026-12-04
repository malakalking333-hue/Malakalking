import { buildScene, drawFrame } from './scene/engine';
import { parsePrompt } from './scene/prompt';
import type { SceneConfig, StyleId } from './scene/types';

export type OutputKind = 'video' | 'image';
export type AspectRatio = '9:16' | '4:5' | '1:1' | '4:3' | '16:9';

/** Output resolution, named by its short side. 2160p (4K) is for still images only. */
export type Quality = '480p' | '720p' | '1080p' | '2160p';

export interface GenerateOptions {
  prompt: string;
  style: StyleId;
  kind: OutputKind;
  ratio: AspectRatio;
  /** Clip length in seconds (video only). */
  duration: number;
  quality: Quality;
  watermark: boolean;
  seed?: number;
  /** Canvas used for the live preview; its size is set by the generator. */
  canvas: HTMLCanvasElement;
  onProgress?: (progress: number, stage: number) => void;
  signal?: AbortSignal;
}

export interface Generated {
  blob: Blob;
  mimeType: string;
  ext: string;
  /** JPEG data URL used as thumbnail. */
  poster: string;
  width: number;
  height: number;
  duration: number;
  seed: number;
  cfg: SceneConfig;
  /** False when the browser cannot record video; the live preview is used instead. */
  recorded: boolean;
}

export const STAGES = ['تحليل الوصف', 'رسم المشهد', 'تحريك الكاميرا', 'تجهيز الملف'];

const RATIO: Record<AspectRatio, number> = { '9:16': 9 / 16, '4:5': 4 / 5, '1:1': 1, '4:3': 4 / 3, '16:9': 16 / 9 };
const even = (v: number) => Math.max(2, Math.round(v / 2) * 2);

/** Pixel size of a ratio from its short side (both sides even, as video encoders need). */
function dims(ratio: AspectRatio, short: number): [number, number] {
  const r = RATIO[ratio];
  return r >= 1 ? [even(short * r), even(short)] : [even(short), even(short / r)];
}

/** Video canvas size. Recording 4K in real time is too heavy, so video stops at 1080p. */
export function videoSize(ratio: AspectRatio, quality: Quality): [number, number] {
  return dims(ratio, { '480p': 480, '720p': 720, '1080p': 1080, '2160p': 1080 }[quality]);
}

/** Still image size: one step larger than video at every quality. */
export function imageSize(ratio: AspectRatio, quality: Quality): [number, number] {
  return dims(ratio, { '480p': 720, '720p': 1080, '1080p': 1440, '2160p': 2160 }[quality]);
}

export function pickMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  for (const m of candidates) if (MediaRecorder.isTypeSupported(m)) return m;
  return null;
}

export function supportsRecording(): boolean {
  return !!pickMime() && typeof HTMLCanvasElement !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype;
}

/** Drive `fn` for `seconds`, using rAF while visible and timers when the tab is hidden. */
function run(seconds: number, fn: (t: number) => void, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    let raf = 0;
    let timer = 0;
    let finished = false;

    const cleanup = () => {
      finished = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
    const fail = () => {
      cleanup();
      reject(new DOMException('تم إلغاء التوليد', 'AbortError'));
    };
    const schedule = () => {
      if (document.hidden) {
        timer = window.setTimeout(loop, 33);
      } else {
        raf = requestAnimationFrame(loop);
        timer = window.setTimeout(loop, 250);
      }
    };
    function loop() {
      if (finished) return;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      if (signal?.aborted) return fail();
      const t = (performance.now() - start) / 1000;
      fn(Math.min(t, seconds));
      if (t >= seconds) {
        cleanup();
        resolve();
        return;
      }
      schedule();
    }
    function onVis() {
      if (finished) return;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      schedule();
    }
    document.addEventListener('visibilitychange', onVis);
    if (signal?.aborted) fail();
    else loop();
  });
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('تعذر تجهيز الملف'))), type, quality);
  });
}

function startRecording(canvas: HTMLCanvasElement, mime: string) {
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };
  const stopped = new Promise<Blob>((resolve, reject) => {
    rec.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      resolve(new Blob(chunks, { type: mime.split(';')[0] }));
    };
    rec.onerror = () => reject(new Error('تعذر تسجيل الفيديو'));
  });
  rec.start(250);
  return {
    stop: () => {
      if (rec.state !== 'inactive') rec.stop();
      return stopped;
    },
  };
}

const BUILD_SECONDS = 1.7;

/**
 * Generate a clip or a still from the prompt. Everything runs on the user's device:
 * the prompt is parsed, a scene is built and rendered on a canvas, and the frames
 * are recorded into a real video file.
 */
export async function generate(o: GenerateOptions): Promise<Generated> {
  const seed = o.seed ?? ((Math.random() * 0xffffffff) >>> 0);
  const cfg = parsePrompt(o.prompt, o.style, seed);
  const [vw, vh] = videoSize(o.ratio, o.quality);
  const canvas = o.canvas;
  canvas.width = vw;
  canvas.height = vh;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('المتصفح لا يدعم الرسم على Canvas');

  const scene = buildScene(cfg, vw, vh, o.duration, o.watermark);
  const still = o.duration * 0.5;

  await run(
    BUILD_SECONDS,
    (t) => {
      drawFrame(ctx, scene, t - BUILD_SECONDS, t / BUILD_SECONDS);
      o.onProgress?.(0.03 + 0.27 * (t / BUILD_SECONDS), t < BUILD_SECONDS * 0.45 ? 0 : 1);
    },
    o.signal,
  );

  if (o.kind === 'image') {
    drawFrame(ctx, scene, still, 1);
    const poster = canvas.toDataURL('image/jpeg', 0.78);
    o.onProgress?.(0.92, 3);
    const [iw, ih] = imageSize(o.ratio, o.quality);
    const big = document.createElement('canvas');
    big.width = iw;
    big.height = ih;
    const bctx = big.getContext('2d', { alpha: false });
    if (!bctx) throw new Error('المتصفح لا يدعم الرسم على Canvas');
    drawFrame(bctx, buildScene(cfg, iw, ih, o.duration, o.watermark), still, 1);
    const blob = await toBlob(big, 'image/jpeg', 0.93);
    o.onProgress?.(1, 3);
    return { blob, mimeType: 'image/jpeg', ext: 'jpg', poster, width: iw, height: ih, duration: 0, seed, cfg, recorded: true };
  }

  const mime = pickMime();
  if (!mime || !('captureStream' in canvas)) {
    drawFrame(ctx, scene, still, 1);
    const poster = canvas.toDataURL('image/jpeg', 0.78);
    const blob = await toBlob(canvas, 'image/jpeg', 0.92);
    return { blob, mimeType: 'image/jpeg', ext: 'jpg', poster, width: vw, height: vh, duration: o.duration, seed, cfg, recorded: false };
  }

  let recorder: ReturnType<typeof startRecording>;
  try {
    recorder = startRecording(canvas, mime);
  } catch {
    drawFrame(ctx, scene, still, 1);
    const poster = canvas.toDataURL('image/jpeg', 0.78);
    const blob = await toBlob(canvas, 'image/jpeg', 0.92);
    return { blob, mimeType: 'image/jpeg', ext: 'jpg', poster, width: vw, height: vh, duration: o.duration, seed, cfg, recorded: false };
  }

  await run(
    o.duration,
    (t) => {
      drawFrame(ctx, scene, t, 1);
      o.onProgress?.(0.3 + 0.68 * (t / o.duration), t < o.duration * 0.88 ? 2 : 3);
    },
    o.signal,
  );
  const blob = await recorder.stop();
  drawFrame(ctx, scene, still, 1);
  const poster = canvas.toDataURL('image/jpeg', 0.78);
  o.onProgress?.(1, 3);
  const ext = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
  return { blob, mimeType: mime.split(';')[0], ext, poster, width: vw, height: vh, duration: o.duration, seed, cfg, recorded: true };
}


