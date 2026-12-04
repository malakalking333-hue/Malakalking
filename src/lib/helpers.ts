import type { AspectRatio, Quality } from './generate';
import type { StyleId } from './scene/types';

export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const STYLE_LABEL: Record<StyleId, string> = { cinematic: 'سينمائي', anime: 'انمي', realistic: 'واقعي' };
export const RATIO_LABEL: Record<AspectRatio, string> = {
  '9:16': 'طولي 9:16',
  '4:5': 'بورتريه 4:5',
  '1:1': 'مربع 1:1',
  '4:3': 'كلاسيكي 4:3',
  '16:9': 'عرضي 16:9',
};
export const QUALITY_LABEL: Record<Quality, string> = { '480p': '480p', '720p': '720p', '1080p': '1080p', '2160p': '4K' };

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

type Nav = Navigator & { canShare?: (data?: ShareData) => boolean };

export function canShareFiles(blob: Blob, filename: string): boolean {
  const nav = navigator as Nav;
  if (!nav.share || typeof File === 'undefined') return false;
  try {
    return !nav.canShare || nav.canShare({ files: [new File([blob], filename, { type: blob.type })] });
  } catch {
    return false;
  }
}

export async function shareBlob(blob: Blob, filename: string, title: string): Promise<boolean> {
  const nav = navigator as Nav;
  await nav.share({ files: [new File([blob], filename, { type: blob.type })], title });
  return true;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function timeAgo(ts: number): string {
  const d = Math.floor((Date.now() - ts) / 1000);
  if (d < 60) return 'الآن';
  const m = Math.floor(d / 60);
  if (m < 60) return `منذ ${m} د`;
  const h = Math.floor(m / 60);
  if (h < 24) return `منذ ${h} س`;
  const days = Math.floor(h / 24);
  if (days === 1) return 'أمس';
  if (days < 30) return `منذ ${days} يوم`;
  return new Date(ts).toISOString().slice(0, 10);
}

export function slug(text: string): string {
  const s = text
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  return s || 'ai-arena';
}
