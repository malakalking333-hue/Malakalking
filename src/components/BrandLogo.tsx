/**
 * The site logo. Drop the original artwork at `src/assets/logo.png` (square,
 * transparent background works best) and it is used everywhere automatically
 * (see src/assets/LOGO.md). Until then a text badge in the same green/gold
 * colours is shown.
 */
import { useState } from 'react';
import logoUrl from '../assets/logoUrl';

export const SITE_NAME = 'خطوة جديدة في حياتك';
export const SITE_NAME_EN = 'malakalking';
export const SITE_TITLE = `${SITE_NAME} ${SITE_NAME_EN}`;

export function BrandLogo({ className = '', large = false }: { className?: string; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const src = logoUrl && !failed ? logoUrl : null;

  if (!src) {
    // Font sizes scale with the badge so the text stays readable at any size.
    const text = large ? 'text-xl' : 'text-[8px] sm:text-[10px]';
    const sub = large ? 'text-lg' : 'text-[7px] sm:text-[9px]';
    return (
      <span
        role="img"
        aria-label={SITE_TITLE}
        className={`inline-flex shrink-0 flex-col items-center justify-center rounded-full text-center ring-4 ring-[#f2c65c] ${large ? 'gap-1 p-4' : 'p-1.5'} ${className}`}
        style={{ background: 'radial-gradient(circle at 30% 22%, #23c39c 0%, #12967f 55%, #0b6b63 100%)' }}
      >
        <span dir="rtl" className={`w-full whitespace-nowrap font-black leading-tight text-white ${text}`}>
          خطوة جديدة
        </span>
        <span dir="rtl" className={`w-full whitespace-nowrap font-black leading-tight text-white ${text}`}>
          في حياتك
        </span>
        <span dir="ltr" className={`font-extrabold italic leading-tight text-[#ffd84a] ${sub}`}>
          malakalking
        </span>
      </span>
    );
  }

  return <img src={src} alt={SITE_TITLE} draggable={false} className={`shrink-0 select-none object-contain ${className}`} onError={() => setFailed(true)} />;
}
