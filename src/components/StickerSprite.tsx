import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { StickerItem } from '../types/birthday';

interface StickerSpriteProps {
  sticker: StickerItem;
  className?: string;
  alt?: string;
}

/**
 * Renders a cute cartoon sticker cleanly.
 * - Bundled default stickers use `mix-blend-multiply` so their pure white
 *   background melts seamlessly into pastel sky and paper canvases.
 * - User-uploaded PNG stickers keep normal blending to preserve true alpha.
 */
export function StickerSprite({ sticker, className = '', alt }: StickerSpriteProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [sticker?.src]);

  if (failed || !sticker?.src) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl bg-white/75 text-center p-3 border border-[var(--bw-border)] ${className}`}
        role="img"
        aria-label={alt ?? sticker?.label ?? 'Cute sticker'}
      >
        <Sparkles className="w-6 h-6 mb-1" style={{ color: 'var(--bw-accent-pink)' }} />
        <span className="text-xs font-medium text-[var(--bw-ink-muted)] truncate max-w-full">
          {sticker?.label ?? 'Sticker'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={sticker.src}
      alt={alt ?? sticker.label}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`select-none object-contain ${
        sticker.isDefaultWhiteBg ? 'sticker-blend-default' : 'sticker-blend-custom'
      } ${className}`}
      draggable={false}
    />
  );
}
