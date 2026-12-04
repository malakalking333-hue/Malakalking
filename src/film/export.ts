import { ArrayBufferTarget, Muxer as Mp4Muxer } from 'mp4-muxer';
import { ArrayBufferTarget as WebmTarget, Muxer as WebmMuxer } from 'webm-muxer';
import { pickMime } from '../lib/generate';
import type { FilmRenderer, FrameOpts } from './render';
import type { FilmProject } from './types';

export interface ExportOptions {
  width: number;
  height: number;
  fps?: number;
  bitrate: number;
  music: AudioBuffer | null;
  frame: FrameOpts;
  onProgress: (frac: number, etaSeconds: number | null) => void;
  signal?: AbortSignal;
}

export interface ExportResult {
  blob: Blob;
  ext: 'mp4' | 'webm';
  mime: string;
  engine: 'webcodecs' | 'recorder';
  audio: boolean;
}

interface Plan {
  container: 'mp4' | 'webm';
  video: string;
  muxVideo: 'avc' | 'vp9' | 'vp8';
  audio: 'aac' | 'opus' | null;
}

const AVC = ['avc1.640028', 'avc1.4d0028', 'avc1.42002a'];
const cancelled = () => new DOMException('تم إلغاء التصدير', 'AbortError');

export const supportsWebCodecs = (): boolean => typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';

async function supported<T extends { supported?: boolean }>(p: Promise<T>): Promise<boolean> {
  try {
    return !!(await p).supported;
  } catch {
    return false;
  }
}

/** Prefer H.264 in MP4 (plays everywhere); fall back to VP9/VP8 in WebM. */
async function makePlan(width: number, height: number, bitrate: number, fps: number, withAudio: boolean): Promise<Plan | null> {
  if (!supportsWebCodecs()) return null;
  const canAudio = withAudio && typeof AudioEncoder !== 'undefined';
  for (const codec of AVC) {
    if (await supported(VideoEncoder.isConfigSupported({ codec, width, height, bitrate, framerate: fps }))) {
      let audio: Plan['audio'] = null;
      if (canAudio) {
        for (const a of ['aac', 'opus'] as const) {
          if (await supported(AudioEncoder.isConfigSupported({ codec: a, sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 }))) {
            audio = a;
            break;
          }
        }
      }
      return { container: 'mp4', video: codec, muxVideo: 'avc', audio };
    }
  }
  for (const [codec, muxVideo] of [
    ['vp09.00.40.08', 'vp9'],
    ['vp8', 'vp8'],
  ] as [string, 'vp9' | 'vp8'][]) {
    if (await supported(VideoEncoder.isConfigSupported({ codec, width, height, bitrate, framerate: fps }))) {
      const audio = canAudio && (await supported(AudioEncoder.isConfigSupported({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 }))) ? 'opus' : null;
      return { container: 'webm', video: codec, muxVideo, audio };
    }
  }
  return null;
}

interface Mux {
  addVideo: (c: EncodedVideoChunk, m?: EncodedVideoChunkMetadata) => void;
  addAudio: ((c: EncodedAudioChunk, m?: EncodedAudioChunkMetadata) => void) | null;
  finish: () => ArrayBuffer;
}

function makeMux(p: Plan, width: number, height: number, fps: number): Mux {
  if (p.container === 'mp4') {
    const target = new ArrayBufferTarget();
    const m = new Mp4Muxer({
      target,
      video: { codec: 'avc', width, height, frameRate: fps },
      audio: p.audio ? { codec: p.audio, numberOfChannels: 2, sampleRate: 48000 } : undefined,
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });
    return { addVideo: (c, meta) => m.addVideoChunk(c, meta), addAudio: p.audio ? (c, meta) => m.addAudioChunk(c, meta) : null, finish: () => (m.finalize(), target.buffer) };
  }
  const target = new WebmTarget();
  const m = new WebmMuxer({
    target,
    video: { codec: p.muxVideo === 'vp9' ? 'V_VP9' : 'V_VP8', width, height, frameRate: fps },
    audio: p.audio ? { codec: 'A_OPUS', numberOfChannels: 2, sampleRate: 48000 } : undefined,
    firstTimestampBehavior: 'offset',
  });
  return { addVideo: (c, meta) => m.addVideoChunk(c, meta), addAudio: p.audio ? (c, meta) => m.addAudioChunk(c, meta) : null, finish: () => (m.finalize(), target.buffer) };
}

const tick = () => new Promise<void>((r) => setTimeout(r, 0));
const waitFor = (enc: { encodeQueueSize: number; addEventListener(type: 'dequeue', l: () => void, o?: { once: boolean }): void }, size: number) =>
  new Promise<void>((r) => {
    if (enc.encodeQueueSize <= size) return r();
    enc.addEventListener('dequeue', () => r(), { once: true });
  });

async function encodeAudio(enc: AudioEncoder, music: AudioBuffer, duration: number, signal?: AbortSignal): Promise<void> {
  const sr = 48000;
  const total = Math.ceil(duration * sr);
  const L = music.getChannelData(0);
  const R = music.numberOfChannels > 1 ? music.getChannelData(1) : L;
  const n = L.length;
  for (let off = 0; off < total; off += sr) {
    if (signal?.aborted) throw cancelled();
    const frames = Math.min(sr, total - off);
    const data = new Float32Array(frames * 2);
    for (let i = 0; i < frames; i++) {
      const idx = (off + i) % n;
      const fade = Math.min(1, (total - off - i) / (sr * 1.5));
      data[i] = L[idx] * fade;
      data[frames + i] = R[idx] * fade;
    }
    enc.encode(new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: frames, numberOfChannels: 2, timestamp: Math.round((off / sr) * 1e6), data }));
    await waitFor(enc, 12);
    if ((off / sr) % 6 === 0) await tick();
  }
}

/** Renders the whole film frame by frame (faster than real time when WebCodecs is available). */
export async function exportFilm(project: FilmProject, renderer: FilmRenderer, o: ExportOptions): Promise<ExportResult> {
  const fps = o.fps ?? 30;
  const plan = await makePlan(o.width, o.height, o.bitrate, fps, !!o.music);
  if (!plan) return recordRealtime(project, renderer, o, fps);

  const canvas = document.createElement('canvas');
  canvas.width = o.width;
  canvas.height = o.height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('المتصفح لا يدعم الرسم على Canvas');
  const mux = makeMux(plan, o.width, o.height, fps);
  let failure: Error | null = null;
  const venc = new VideoEncoder({
    output: (chunk, meta) => {
      if (!failure) mux.addVideo(chunk, meta);
    },
    error: (e) => {
      failure = e;
    },
  });
  venc.configure({ codec: plan.video, width: o.width, height: o.height, bitrate: o.bitrate, framerate: fps });
  const aenc = plan.audio && o.music ? new AudioEncoder({ output: (chunk, meta) => mux.addAudio?.(chunk, meta), error: (e) => (failure = e) }) : null;
  aenc?.configure({ codec: plan.audio ?? 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 });

  const total = Math.max(1, Math.round(project.duration * fps));
  const started = performance.now();
  const report = (frac: number) => {
    const elapsed = (performance.now() - started) / 1000;
    o.onProgress(frac, frac > 0.02 ? (elapsed / frac) * (1 - frac) : null);
  };
  try {
    for (let i = 0; i < total; i++) {
      if (o.signal?.aborted) throw cancelled();
      if (failure) throw failure;
      renderer.draw(ctx, i / fps, o.frame);
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
      venc.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      frame.close();
      await waitFor(venc, 6);
      if (i % 4 === 0) {
        await tick();
        report(i / total);
      }
    }
    await venc.flush();
    if (aenc && o.music) {
      await encodeAudio(aenc, o.music, project.duration, o.signal);
      await aenc.flush();
    }
    if (failure) throw failure;
  } finally {
    if (venc.state !== 'closed') venc.close();
    if (aenc && aenc.state !== 'closed') aenc.close();
  }
  const buffer = mux.finish();
  const mime = plan.container === 'mp4' ? 'video/mp4' : 'video/webm';
  o.onProgress(1, 0);
  return { blob: new Blob([buffer], { type: mime }), ext: plan.container, mime, engine: 'webcodecs', audio: !!aenc };
}

/** Browsers without WebCodecs: record in real time with MediaRecorder (takes as long as the film). */
async function recordRealtime(project: FilmProject, renderer: FilmRenderer, o: ExportOptions, fps: number): Promise<ExportResult> {
  const mime = pickMime();
  if (!mime) throw new Error('المتصفح لا يدعم تسجيل الفيديو');
  const canvas = document.createElement('canvas');
  canvas.width = o.width;
  canvas.height = o.height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('المتصفح لا يدعم الرسم على Canvas');
  const stream = canvas.captureStream(fps);
  let ac: AudioContext | null = null;
  let src: AudioBufferSourceNode | null = null;
  if (o.music) {
    ac = new AudioContext();
    src = ac.createBufferSource();
    src.buffer = o.music;
    src.loop = true;
    const dest = ac.createMediaStreamDestination();
    src.connect(dest);
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    src.start();
  }
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: o.bitrate });
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  const done = new Promise<Blob>((resolve) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: mime.split(';')[0] }));
  });
  rec.start(500);
  const started = performance.now();
  let raf = 0;
  let timer = 0;
  try {
    await new Promise<void>((resolve, reject) => {
      const step = () => {
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        if (o.signal?.aborted) return reject(cancelled());
        const t = (performance.now() - started) / 1000;
        if (t >= project.duration) {
          renderer.draw(ctx, project.duration - 0.01, o.frame);
          return resolve();
        }
        renderer.draw(ctx, t, o.frame);
        o.onProgress(t / project.duration, project.duration - t);
        raf = requestAnimationFrame(step);
        timer = window.setTimeout(step, 120);
      };
      step();
    });
    await new Promise((r) => setTimeout(r, 350));
  } finally {
    if (rec.state !== 'inactive') rec.stop();
    src?.stop();
    if (ac) void ac.close().catch(() => {});
    stream.getTracks().forEach((t) => t.stop());
  }
  const blob = await done;
  o.onProgress(1, 0);
  return { blob, ext: mime.startsWith('video/mp4') ? 'mp4' : 'webm', mime: mime.split(';')[0], engine: 'recorder', audio: !!o.music };
}

/** Rough output size guide for the export panel. */
export function estimateSize(seconds: number, bitrate: number): string {
  const mb = (seconds * bitrate) / 8 / 1e6;
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} جيجا` : mb >= 10 ? `${Math.round(mb)} ميجا` : `${mb.toFixed(1)} ميجا`;
}
