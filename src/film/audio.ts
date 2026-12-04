import type { MusicMood } from './types';

interface Mood {
  bpm: number;
  root: number;
  scale: number[];
  wave: OscillatorType;
  cutoff: number;
  drums: boolean;
  pad: number;
}

const MOODS: Record<Exclude<MusicMood, 'none'>, Mood> = {
  calm: { bpm: 72, root: 220, scale: [0, 2, 4, 7, 9], wave: 'sine', cutoff: 1400, drums: false, pad: 0.5 },
  epic: { bpm: 100, root: 110, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'sawtooth', cutoff: 900, drums: true, pad: 0.32 },
  happy: { bpm: 124, root: 262, scale: [0, 2, 4, 7, 9], wave: 'triangle', cutoff: 2600, drums: true, pad: 0.3 },
  dark: { bpm: 60, root: 98, scale: [0, 2, 3, 5, 6, 8, 10], wave: 'sawtooth', cutoff: 500, drums: false, pad: 0.45 },
  romantic: { bpm: 80, root: 196, scale: [0, 2, 4, 5, 7, 9, 11], wave: 'triangle', cutoff: 1800, drums: false, pad: 0.42 },
  kids: { bpm: 132, root: 330, scale: [0, 2, 4, 7, 9], wave: 'triangle', cutoff: 3000, drums: true, pad: 0.28 },
  space: { bpm: 70, root: 165, scale: [0, 2, 4, 6, 8, 10], wave: 'sine', cutoff: 2200, drums: false, pad: 0.55 },
};

const PROGRESSION = [
  [0, 3, 4],
  [0, 2, 5],
  [0, 3, 5],
  [0, 4, 3],
];

/** Length of the music loop that is repeated under a film. */
export const LOOP_SECONDS = 48;

/**
 * Generates a looping soundtrack for a mood with the Web Audio API (no audio files).
 * Returns a 48 kHz stereo buffer, or null when the browser has no audio support.
 */
export async function renderMusic(mood: MusicMood, seconds = LOOP_SECONDS): Promise<AudioBuffer | null> {
  if (mood === 'none' || typeof OfflineAudioContext === 'undefined') return null;
  const m = MOODS[mood];
  const sr = 48000;
  const ctx = new OfflineAudioContext(2, Math.ceil(sr * seconds), sr);
  const master = ctx.createGain();
  master.gain.value = 0.6;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = m.cutoff;
  lp.connect(master);
  master.connect(ctx.destination);
  const beat = 60 / m.bpm;
  const bar = beat * 4;
  const bars = Math.floor(seconds / bar);
  const note = (deg: number, oct: number) => m.root * Math.pow(2, oct + m.scale[((deg % m.scale.length) + m.scale.length) % m.scale.length] / 12);

  for (let b = 0; b < bars; b++) {
    const t0 = b * bar;
    const chord = PROGRESSION[b % PROGRESSION.length];
    // pad chord
    for (const deg of chord) {
      const o = ctx.createOscillator();
      o.type = m.wave;
      o.frequency.value = note(deg, 0);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(m.pad * 0.18, t0 + 0.4);
      g.gain.setValueAtTime(m.pad * 0.18, t0 + bar - 0.3);
      g.gain.linearRampToValueAtTime(0, t0 + bar);
      o.connect(g);
      g.connect(lp);
      o.start(t0);
      o.stop(t0 + bar + 0.05);
    }
    // bass
    const bass = ctx.createOscillator();
    bass.type = 'sine';
    bass.frequency.value = note(chord[0], -1);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.35, t0);
    bg.gain.exponentialRampToValueAtTime(0.05, t0 + bar * 0.9);
    bass.connect(bg);
    bg.connect(master);
    bass.start(t0);
    bass.stop(t0 + bar);
    // melody: eighth notes following a fixed pattern so the loop is seamless
    for (let k = 0; k < 8; k++) {
      const t = t0 + k * (bar / 8);
      const deg = (b * 3 + k * 2) % 7;
      if ((b + k) % 5 === 4) continue;
      const o = ctx.createOscillator();
      o.type = m.wave === 'sawtooth' ? 'triangle' : m.wave;
      o.frequency.value = note(deg, 1);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + bar / 8);
      o.connect(g);
      g.connect(lp);
      o.start(t);
      o.stop(t + bar / 8 + 0.02);
    }
    if (m.drums) {
      for (let k = 0; k < 4; k++) {
        const t = t0 + k * beat;
        const kick = ctx.createOscillator();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(150, t);
        kick.frequency.exponentialRampToValueAtTime(40, t + 0.15);
        const kg = ctx.createGain();
        kg.gain.setValueAtTime(0.6, t);
        kg.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        kick.connect(kg);
        kg.connect(master);
        kick.start(t);
        kick.stop(t + 0.22);
        const hat = ctx.createOscillator();
        hat.type = 'square';
        hat.frequency.value = 6000 + (k % 2) * 2000;
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(0.03, t + beat / 2);
        hg.gain.exponentialRampToValueAtTime(0.001, t + beat / 2 + 0.06);
        hat.connect(hg);
        hg.connect(master);
        hat.start(t + beat / 2);
        hat.stop(t + beat / 2 + 0.07);
      }
    }
  }
  try {
    return await ctx.startRendering();
  } catch {
    return null;
  }
}
