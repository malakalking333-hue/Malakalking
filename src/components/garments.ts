import { mix } from '../lib/scene/util';

export type GarmentId = 'tee' | 'hoodie' | 'jacket' | 'dress' | 'cap' | 'shades';
export type GarmentKind = 'top' | 'dress' | 'head' | 'eyes';

export interface Garment {
  id: GarmentId;
  name: string;
  kind: GarmentKind;
  w: number;
  h: number;
  /** Vertical point of the garment (0..1) that sits on the anchor: shoulders, forehead or eyes. */
  anchorY: number;
  baseScale: number;
}

export const GARMENTS: Garment[] = [
  { id: 'tee', name: 'تيشيرت', kind: 'top', w: 200, h: 220, anchorY: 0.1, baseScale: 1 },
  { id: 'hoodie', name: 'هودي', kind: 'top', w: 200, h: 240, anchorY: 0.16, baseScale: 1.05 },
  { id: 'jacket', name: 'جاكيت', kind: 'top', w: 200, h: 240, anchorY: 0.1, baseScale: 1.05 },
  { id: 'dress', name: 'فستان', kind: 'dress', w: 200, h: 300, anchorY: 0.075, baseScale: 1.05 },
  { id: 'cap', name: 'كاب', kind: 'head', w: 200, h: 130, anchorY: 0.98, baseScale: 0.36 },
  { id: 'shades', name: 'نظارة', kind: 'eyes', w: 200, h: 80, anchorY: 0.5, baseScale: 0.42 },
];

export const GARMENT_COLORS = ['#a855f7', '#ec4899', '#f8fafc', '#1f2937', '#2563eb', '#16a34a', '#f59e0b', '#dc2626'];

const O = 'stroke-linejoin="round"';

/** Returns the SVG markup of a garment. `sized` adds intrinsic dimensions (needed for export). */
export function garmentSvg(id: GarmentId, color: string, sized = false): string {
  const dark = mix(color, '#000000', 0.22);
  const darker = mix(color, '#000000', 0.42);
  let body = '';
  switch (id) {
    case 'tee':
      body =
        `<path d="M70 22 Q100 46 130 22 L152 30 L192 64 L172 98 L150 84 L150 202 Q100 210 50 202 L50 84 L28 98 L8 64 L48 30 Z" fill="${color}" stroke="${darker}" stroke-width="2.5" ${O}/>` +
        `<path d="M150 84 L150 202 Q125 206 100 206 L100 34 L130 22 L152 30 L192 64 L172 98 Z" fill="#000" opacity=".1"/>` +
        `<path d="M70 22 Q100 46 130 22" fill="none" stroke="${darker}" stroke-width="7" stroke-linecap="round"/>` +
        `<path d="M50 84 L50 62 M150 84 L150 62" stroke="${darker}" stroke-width="1.5" opacity=".45"/>`;
      break;
    case 'hoodie':
      body =
        `<path d="M72 34 Q100 46 128 34 L152 40 L178 70 L186 206 L160 208 L156 104 L156 222 L44 222 L44 104 L40 208 L14 206 L22 70 L48 40 Z" fill="${color}" stroke="${darker}" stroke-width="2.5" ${O}/>` +
        `<path d="M156 104 L156 222 L100 222 L100 44 L128 34 L152 40 L178 70 L186 206 L160 208 Z" fill="#000" opacity=".1"/>` +
        `<path d="M58 44 Q100 -8 142 44 Q100 62 58 44 Z" fill="${dark}" stroke="${darker}" stroke-width="2"/>` +
        `<path d="M74 52 Q100 70 126 52" fill="none" stroke="${darker}" stroke-width="3" opacity=".6"/>` +
        `<path d="M68 156 L132 156 L142 206 L58 206 Z" fill="${dark}" stroke="${darker}" stroke-width="1.5"/>` +
        `<path d="M88 58 L86 98 M112 58 L114 98" stroke="#f4f4f5" stroke-width="2.5" stroke-linecap="round"/>` +
        `<path d="M44 214 L156 214" stroke="${darker}" stroke-width="5" opacity=".55"/>`;
      break;
    case 'jacket':
      body =
        `<path d="M70 40 Q100 56 130 40 L130 222 L70 222 Z" fill="#d4d4d8"/>` +
        `<path d="M70 40 Q100 56 130 40" fill="none" stroke="#a1a1aa" stroke-width="4"/>` +
        `<path d="M74 24 L50 32 L22 62 L14 206 L40 208 L44 104 L44 222 L94 222 L94 60 Z" fill="${color}" stroke="${darker}" stroke-width="2.5" ${O}/>` +
        `<path d="M126 24 L150 32 L178 62 L186 206 L160 208 L156 104 L156 222 L106 222 L106 60 Z" fill="${color}" stroke="${darker}" stroke-width="2.5" ${O}/>` +
        `<path d="M126 24 L150 32 L178 62 L186 206 L160 208 L156 104 L156 222 L106 222 L106 60 Z" fill="#000" opacity=".1"/>` +
        `<path d="M74 24 L94 60 L70 70 L58 40 Z" fill="${dark}" stroke="${darker}" stroke-width="2"/>` +
        `<path d="M126 24 L106 60 L130 70 L142 40 Z" fill="${dark}" stroke="${darker}" stroke-width="2"/>` +
        `<path d="M94 60 L94 222 M106 60 L106 222" stroke="${darker}" stroke-width="2" opacity=".7"/>` +
        `<path d="M56 150 L84 150 M116 150 L144 150" stroke="${darker}" stroke-width="2.5" opacity=".6"/>`;
      break;
    case 'dress':
      body =
        `<path d="M72 22 Q100 42 128 22 L146 30 L152 72 L138 80 L136 104 Q152 160 182 284 Q100 300 18 284 Q48 160 64 104 L62 80 L48 72 L54 30 Z" fill="${color}" stroke="${darker}" stroke-width="2.5" ${O}/>` +
        `<path d="M128 22 L146 30 L152 72 L138 80 L136 104 Q152 160 182 284 Q140 294 100 294 L100 34 Z" fill="#000" opacity=".1"/>` +
        `<path d="M64 104 L136 104" stroke="${darker}" stroke-width="6" opacity=".8"/>` +
        `<path d="M72 22 Q100 42 128 22" fill="none" stroke="${darker}" stroke-width="6" stroke-linecap="round"/>` +
        `<path d="M80 120 Q70 200 50 280 M120 120 Q130 200 150 280" stroke="${darker}" stroke-width="1.5" opacity=".35" fill="none"/>`;
      break;
    case 'cap':
      body =
        `<path d="M28 104 Q26 22 100 22 Q174 22 172 104 Z" fill="${color}" stroke="${darker}" stroke-width="2.5" ${O}/>` +
        `<path d="M100 22 Q174 22 172 104 L100 98 Z" fill="#000" opacity=".1"/>` +
        `<path d="M14 104 Q100 88 196 112 Q120 126 14 104 Z" fill="${dark}" stroke="${darker}" stroke-width="2.5" ${O}/>` +
        `<path d="M100 22 Q104 60 100 92" stroke="${darker}" stroke-width="1.5" opacity=".4" fill="none"/>` +
        `<circle cx="100" cy="24" r="4" fill="${darker}"/>`;
      break;
    case 'shades': {
      const lens = mix(color, '#05070c', 0.72);
      body =
        `<path d="M6 26 L194 26" stroke="#18181b" stroke-width="6" stroke-linecap="round"/>` +
        `<rect x="14" y="20" width="76" height="44" rx="18" fill="${lens}" stroke="#3f3f46" stroke-width="3"/>` +
        `<rect x="110" y="20" width="76" height="44" rx="18" fill="${lens}" stroke="#3f3f46" stroke-width="3"/>` +
        `<path d="M90 30 Q100 22 110 30" stroke="#18181b" stroke-width="6" fill="none"/>` +
        `<path d="M26 32 L50 27 M122 32 L146 27" stroke="#fff" stroke-width="3" opacity=".35" stroke-linecap="round"/>`;
      break;
    }
  }
  const g = GARMENTS.find((x) => x.id === id)!;
  const size = sized ? ` width="${g.w}" height="${g.h}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.w} ${g.h}"${size}>${body}</svg>`;
}
