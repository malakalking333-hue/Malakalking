import { hslAdjust, mix } from './util';
import type { StyleId, TerrainId, TimeId, WeatherId } from './types';

export interface Palette {
  skyTop: string;
  skyMid: string;
  skyLow: string;
  sun: string;
  glow: string;
  moon: string;
  far: string;
  near: string;
  haze: string;
  water: string;
  cloudLight: string;
  cloudDark: string;
  window: string;
  accent: string;
  /** Star visibility 0..1 */
  stars: number;
  /** Daylight 0..1 (drives window lights, lamp glow…). */
  light: number;
}

const BASE: Record<TimeId, Palette> = {
  sunset: {
    skyTop: '#1a1040',
    skyMid: '#7b2d82',
    skyLow: '#ff8f52',
    sun: '#ffd9a0',
    glow: '#ff7a3c',
    moon: '#ffe9c9',
    far: '#5a2f6b',
    near: '#160a1e',
    haze: '#c96a7a',
    water: '#3a1c4a',
    cloudLight: '#ffb48a',
    cloudDark: '#5e2f6e',
    window: '#ffd27a',
    accent: '#ff5fa2',
    stars: 0.25,
    light: 0.45,
  },
  night: {
    skyTop: '#040716',
    skyMid: '#0c1a3f',
    skyLow: '#24407a',
    sun: '#fff3d6',
    glow: '#6f8fd8',
    moon: '#eef3ff',
    far: '#14224a',
    near: '#04060f',
    haze: '#2a4274',
    water: '#0a1530',
    cloudLight: '#33477a',
    cloudDark: '#0f1730',
    window: '#ffd27a',
    accent: '#ff4fd8',
    stars: 1,
    light: 0.1,
  },
  dawn: {
    skyTop: '#2b3f7a',
    skyMid: '#9a7fb5',
    skyLow: '#ffc9a8',
    sun: '#fff1d6',
    glow: '#ffb38a',
    moon: '#fff4e6',
    far: '#7a6fa3',
    near: '#1d1b36',
    haze: '#d9a9b8',
    water: '#5a5a8f',
    cloudLight: '#ffe3d1',
    cloudDark: '#a98bb0',
    window: '#ffe2a8',
    accent: '#ff8fb1',
    stars: 0.1,
    light: 0.65,
  },
  day: {
    skyTop: '#1c63c9',
    skyMid: '#4f9be8',
    skyLow: '#c9e6ff',
    sun: '#fffbe8',
    glow: '#fff2c2',
    moon: '#ffffff',
    far: '#6c98c9',
    near: '#12301f',
    haze: '#b5d4f0',
    water: '#1f5f9a',
    cloudLight: '#ffffff',
    cloudDark: '#b7d0ea',
    window: '#dff1ff',
    accent: '#ffd24a',
    stars: 0,
    light: 1,
  },
  dusk: {
    skyTop: '#090d2b',
    skyMid: '#2b2a6b',
    skyLow: '#c4567b',
    sun: '#ffc9a0',
    glow: '#b0527a',
    moon: '#f3ecff',
    far: '#2a2858',
    near: '#08081a',
    haze: '#6a4a80',
    water: '#1a1840',
    cloudLight: '#b76a8f',
    cloudDark: '#2a2552',
    window: '#ffd27a',
    accent: '#8a7dff',
    stars: 0.6,
    light: 0.25,
  },
};

const SPACE: Palette = {
  skyTop: '#02020a',
  skyMid: '#070616',
  skyLow: '#140b2e',
  sun: '#ffffff',
  glow: '#8a5cf6',
  moon: '#e8e4ff',
  far: '#1c1836',
  near: '#06050d',
  haze: '#3a2a66',
  water: '#0a0820',
  cloudLight: '#3a2a66',
  cloudDark: '#120c26',
  window: '#ffd27a',
  accent: '#c084fc',
  stars: 1,
  light: 0,
};

const SKY_KEYS = ['skyTop', 'skyMid', 'skyLow', 'far', 'haze', 'cloudLight', 'cloudDark'] as const;

export function makePalette(
  time: TimeId,
  style: StyleId,
  weather: WeatherId,
  terrain: TerrainId,
): Palette {
  const p: Palette = { ...(terrain === 'space' ? SPACE : BASE[time]) };

  if (style === 'anime') {
    for (const k of SKY_KEYS) p[k] = hslAdjust(p[k], 0, 0.16, 0.035);
    p.near = hslAdjust(p.near, 0, 0.12, 0.025);
  } else if (style === 'realistic') {
    for (const k of SKY_KEYS) p[k] = hslAdjust(p[k], 0, -0.14, 0);
    p.near = hslAdjust(p.near, 0, -0.08, 0);
  }

  if (weather === 'rain') {
    p.skyTop = mix(p.skyTop, '#161b28', 0.6);
    p.skyMid = mix(p.skyMid, '#2a3142', 0.6);
    p.skyLow = mix(p.skyLow, '#4a5568', 0.55);
    p.cloudLight = mix(p.cloudLight, '#5b6474', 0.6);
    p.cloudDark = mix(p.cloudDark, '#1f242e', 0.6);
    p.haze = mix(p.haze, '#596273', 0.45);
    p.far = mix(p.far, '#2a3242', 0.4);
    p.light *= 0.75;
    p.stars = 0;
  } else if (weather === 'snow') {
    p.skyTop = mix(p.skyTop, '#7d8aa3', 0.3);
    p.skyMid = mix(p.skyMid, '#a9b4c8', 0.35);
    p.skyLow = mix(p.skyLow, '#dfe6f0', 0.45);
    p.cloudLight = mix(p.cloudLight, '#e6ecf5', 0.6);
    p.cloudDark = mix(p.cloudDark, '#8d98ad', 0.5);
    p.haze = mix(p.haze, '#d5dce8', 0.5);
    p.stars *= 0.3;
  } else if (weather === 'fog') {
    p.haze = mix(p.haze, '#b4bac6', 0.45);
    p.skyLow = mix(p.skyLow, '#b4bac6', 0.25);
  }

  return p;
}
