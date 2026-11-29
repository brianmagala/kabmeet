import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, SmilePlus, X } from 'lucide-react';
import type { FloatingHeart } from '../hooks/useSessionRealtime';
import { QUICK_REACTIONS, REACTIONS, REACTION_GROUPS } from '../shared/reactions';
import { stickerUrl } from '../shared/stickers';

export interface TapHeartBurst {
  id: string;
  xPercent: number;
  yPercent: number;
  emoji: string;
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest('button, a, input, textarea, select, [role="button"], [data-no-doubletap="true"]'),
  );
}

export function useDoubleTapLike(onLike: (xPercent: number, yPercent: number) => void) {
  const [tapBursts, setTapBursts] = useState<TapHeartBurst[]>([]);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const spawnBurst = useCallback(
    (clientX: number, clientY: number, container: HTMLElement) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const xPercent = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
      const yPercent = Math.max(12, Math.min(88, ((clientY - rect.top) / rect.height) * 100));
      const id = `tap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      setTapBursts((prev) => [...prev.slice(-10), { id, xPercent, yPercent, emoji: '❤️' }]);
      window.setTimeout(() => {
        setTapBursts((prev) => prev.filter((b) => b.id !== id));
      }, 980);

      onLike(xPercent, yPercent);
    },
    [onLike],
  );

  const onDoubleClick = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (isInteractiveTarget(e.target)) return;
      spawnBurst(e.clientX, e.clientY, e.currentTarget);
    },
    [spawnBurst],
  );

  const onTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      if (isInteractiveTarget(e.target)) return;
      const touch = e.changedTouches[0];
      if (!touch) return;
      const now = Date.now();
      const prev = lastTapRef.current;

      if (
        prev &&
        now - prev.time < 320 &&
        Math.hypot(touch.clientX - prev.x, touch.clientY - prev.y) < 48
      ) {
        lastTapRef.current = null;
        spawnBurst(touch.clientX, touch.clientY, e.currentTarget);
      } else {
        lastTapRef.current = { time: now, x: touch.clientX, y: touch.clientY };
      }
    },
    [spawnBurst],
  );

  return {
    tapBursts,
    doubleTapHandlers: {
      onDoubleClick,
      onTouchEnd,
    },
  };
}

export function FloatingReactionsOverlay({
  hearts,
  tapBursts,
}: {
  hearts: FloatingHeart[];
  tapBursts: TapHeartBurst[];
}) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {/* Floating multi-emoji stream reactions animated with emoji-sway-float */}
      {hearts.map((h) => (
        <div
          key={h.id}
          style={{ left: `${h.leftPercent}%` }}
          className="animate-emoji-float absolute bottom-16 flex -translate-x-1/2 flex-col items-center gap-0.5"
        >
          {h.sticker ? (
            <img src={stickerUrl(h.sticker.id)} alt="" width={96} height={96} className="h-24 w-24 drop-shadow-lg" />
          ) : (
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-night-forest/85 text-xl shadow-lg backdrop-blur-sm">
              {h.emoji}
            </span>
          )}
          {h.userName && (
            <span className="max-w-[96px] truncate rounded-full bg-night-forest/85 px-2 py-0.5 text-[10px] font-medium text-mist/90">
              {h.userName}
            </span>
          )}
        </div>
      ))}

      {/* Double-tap ❤️ Like pop bursts directly at tap coordinates */}
      {tapBursts.map((b) => (
        <div
          key={b.id}
          style={{ left: `${b.xPercent}%`, top: `${b.yPercent}%` }}
          className="animate-doubletap-heart absolute flex items-center justify-center"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-live-red/75 bg-night-forest/70 text-4xl shadow-2xl backdrop-blur-xs">
            {b.emoji}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ReactionBar({
  onReact,
  compact = false,
  collapsible = false,
}: {
  onReact: (emoji: string) => void;
  compact?: boolean;
  collapsible?: boolean;
}) {
  const [expanded, setExpanded] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);
  const [recentEmoji, setRecentEmoji] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [popPos, setPopPos] = useState<{ bottom: number; right: number } | null>(null);

  const handleSelect = (emoji: string) => {
    setRecentEmoji(emoji);
    onReact(emoji);
    window.setTimeout(() => {
      setRecentEmoji((curr) => (curr === emoji ? null : curr));
    }, 260);
  };

  // Close on Esc (and give focus back to the button), or on a tap outside. Focus the first emoji on open.
  useEffect(() => {
    if (!moreOpen) return;
    // The stage clips anything that sticks out of it (and is short on phones), so the popover is drawn on the page
    // itself, just above the button, and kept inside the screen.
    const place = () => {
      const r = moreRef.current?.getBoundingClientRect();
      if (!r) return;
      const width = Math.min(304, window.innerWidth - 24);
      const right = Math.min(Math.max(12, window.innerWidth - r.right), window.innerWidth - width - 12);
      setPopPos({ bottom: Math.max(12, window.innerHeight - r.top + 8), right });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMoreOpen(false);
        moreRef.current?.focus();
      }
    };
    const onDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (wrapRef.current?.contains(t) || popRef.current?.contains(t)) return;
      setMoreOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [moreOpen]);

  // Move focus into the popover when it first appears (it is drawn one render after it opens).
  const popShown = moreOpen && popPos !== null;
  useEffect(() => {
    if (popShown) popRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
  }, [popShown]);

  const size = compact ? 'h-8 w-8 text-base' : 'h-8 w-8 text-lg sm:h-9 sm:w-9';
  const button = (emoji: string, label: string, keyName: string) => {
    const active = recentEmoji === emoji;
    return (
      <button
        key={keyName}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSelect(emoji);
        }}
        title={label}
        aria-label={`React with ${label}`}
        className={`inline-flex shrink-0 items-center justify-center rounded-full transition-transform duration-150 active:scale-90 [@media(hover:hover)]:hover:scale-125 [@media(hover:hover)]:hover:bg-white/15 ${
          active ? 'scale-125 bg-signal-green/25 ring-1 ring-signal-green' : ''
        } ${size}`}
      >
        <span aria-hidden="true">{emoji}</span>
      </button>
    );
  };

  return (
    <div ref={wrapRef} data-no-doubletap="true" className="relative inline-flex max-w-full">
      <div
        role="group"
        aria-label="Floating emoji reactions"
        className={`inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-amber-gold/45 bg-night-forest/90 shadow-xl backdrop-blur-md ${
          compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
        }`}
      >
        {expanded && (
          <>
            {QUICK_REACTIONS.map((r) => button(r.emoji, r.label, r.emoji))}
            <button
              ref={moreRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMoreOpen((p) => !p);
              }}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              aria-label="More reactions"
              title="More reactions"
              className={`inline-flex shrink-0 items-center justify-center rounded-full border border-white/25 text-mist/90 transition-colors hover:bg-white/15 hover:text-sun-yellow ${size}`}
            >
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </button>
          </>
        )}

        {collapsible && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((prev) => !prev);
              setMoreOpen(false);
            }}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse reaction bar' : 'Expand reaction bar'}
            title={expanded ? 'Hide reactions' : 'Show reactions'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-mist/80 transition-colors hover:bg-white/15 hover:text-sun-yellow"
          >
            {expanded ? <X className="h-3.5 w-3.5" /> : <SmilePlus className="h-4 w-4 text-signal-green" />}
          </button>
        )}
      </div>

      {moreOpen && expanded && popPos && createPortal(
        <div
          ref={popRef}
          role="dialog"
          aria-label="More reactions"
          style={{ position: 'fixed', bottom: popPos.bottom, right: popPos.right }}
          className="z-[60] max-h-[70vh] w-[min(19rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-amber-gold/45 bg-night-forest/95 p-3 shadow-2xl backdrop-blur-md"
        >
          {REACTION_GROUPS.map((g) => (
            <div key={g.id} className="mb-2 last:mb-0">
              <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-sun-yellow">{g.label}</p>
              <div className="flex flex-wrap gap-1">
                {REACTIONS.filter((r) => r.group === g.id).map((r) => button(r.emoji, r.label, `more-${r.emoji}`))}
              </div>
            </div>
          ))}
        </div>
      ,
        document.body,
      )}
    </div>
  );
}
