import { useEffect, useRef, useState } from 'react';
import { Film, Image as ImageIcon, Play, Sparkles } from 'lucide-react';
import { useApp } from '../store';
import type { MediaItem } from '../types';
import { formatDuration } from '../lib/helpers';

function MediaCard({ item }: { item: MediaItem }) {
  const { openViewer } = useApp();
  const [failed, setFailed] = useState(false);
  const isVideo = item.type === 'video';

  return (
    <button
      type="button"
      onClick={() => openViewer(item)}
      className="group relative aspect-[5/7] w-full overflow-hidden rounded-[20px] bg-surface-2 text-start"
      aria-label={`${isVideo ? 'فيديو' : 'صورة'}: ${item.title}`}
    >
      {failed || !item.poster ? (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand/30 to-brand-2/30">
          <ImageIcon className="h-8 w-8 text-white/50" />
        </div>
      ) : (
        <img
          src={item.poster}
          alt={item.title}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-transparent" />

      <span className="absolute start-2.5 top-2.5 flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] font-semibold backdrop-blur-sm">
        {isVideo ? <Play className="h-3 w-3 fill-white" /> : <ImageIcon className="h-3 w-3" />}
        {isVideo && item.duration ? <span dir="ltr">{formatDuration(item.duration)}</span> : null}
        {item.mine && <span className="text-purple-300">· ملكك</span>}
      </span>

      <span className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-1.5 text-xs font-bold text-white sm:text-sm">
        {isVideo ? <Film className="h-3.5 w-3.5 shrink-0 text-purple-300" /> : <Sparkles className="h-3.5 w-3.5 shrink-0 text-pink-300" />}
        <span className="truncate">{item.title}</span>
      </span>
    </button>
  );
}

/** Responsive media grid. A single shared <video> plays the hovered card's preview. */
export function GalleryGrid({ items, emptyText = 'لا يوجد محتوى هنا بعد' }: { items: MediaItem[]; emptyText?: string }) {
  const { autoplay } = useApp();
  const [hover, setHover] = useState<{ x: number; y: number; w: number; h: number; src: string } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (hover) {
      if (v.src !== hover.src) v.src = hover.src;
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [hover]);

  if (items.length === 0) {
    return <p className="rounded-3xl border border-dashed border-white/10 py-14 text-center text-sm text-faint">{emptyText}</p>;
  }

  const startHover = (el: HTMLElement) => {
    if (!autoplay || !gridRef.current) return;
    const g = gridRef.current.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const src = el.dataset.src;
    if (!src) return;
    setHover({ x: r.left - g.left, y: r.top - g.top, w: r.width, h: r.height, src });
  };

  return (
    <div ref={gridRef} className="relative grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {items.map((it) => (
        <div
          key={it.id}
          data-src={it.type === 'video' ? it.src : undefined}
          onPointerEnter={(e) => e.pointerType === 'mouse' && startHover(e.currentTarget)}
          onPointerLeave={() => setHover(null)}
        >
          <MediaCard item={it} />
        </div>
      ))}
      {hover && (
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          preload="metadata"
          style={{ left: hover.x, top: hover.y, width: hover.w, height: hover.h }}
          className="pointer-events-none absolute z-10 rounded-[20px] object-cover"
        />
      )}
    </div>
  );
}
