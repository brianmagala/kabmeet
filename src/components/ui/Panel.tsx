import React, { useEffect, useRef } from 'react';
import { stickerUrl } from '../../shared/stickers';

/** The card of the site. `lift` when the whole card can be opened. */
export function Panel({
  as: Tag = 'div',
  lift = false,
  className = '',
  ...rest
}: React.HTMLAttributes<HTMLElement> & { as?: 'div' | 'section' | 'article' | 'aside' | 'li'; lift?: boolean }) {
  return <Tag {...rest} className={`kab-panel ${lift ? 'kab-panel-lift' : ''} ${className}`} />;
}

/** The dot grid behind a header. The dots near the pointer light up. Its parent must be `relative`. */
export function Backdrop() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const follow = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--x', `${e.clientX - r.left}px`);
      el.style.setProperty('--y', `${e.clientY - r.top}px`);
    };
    parent.addEventListener('pointermove', follow);
    return () => parent.removeEventListener('pointermove', follow);
  }, []);
  return (
    <div ref={box} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      <div className="kab-dots" />
      <div className="kab-dots kab-dots-lit" />
    </div>
  );
}

/** The top of a page: a terminal line, the title, one sentence, the main buttons, and room for a picture. */
export function PageHero({
  prompt,
  title,
  children,
  actions,
  art,
  className = '',
}: {
  /** Short and lower case, as typed in a terminal: "kabstream --live" */
  prompt: string;
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  art?: React.ReactNode;
  className?: string;
}) {
  return (
    <Panel as="section" className={`overflow-hidden px-5 py-7 sm:px-8 sm:py-10 ${className}`}>
      <Backdrop />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 max-w-2xl">
          <p className="kab-prompt" aria-hidden="true">
            &gt; {prompt}
            <span className="kab-caret" />
          </p>
          <h1 className="mt-2 text-3xl font-bold uppercase leading-tight tracking-wide sm:text-5xl">{title}</h1>
          {children && <div className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{children}</div>}
          {actions && <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>}
        </div>
        {art && <div className="shrink-0">{art}</div>}
      </div>
    </Panel>
  );
}

/** A heading for a part of a page, with an optional button at the end of the line. */
export function SectionTitle({
  title,
  count,
  action,
  id,
}: {
  title: string;
  count?: number;
  action?: React.ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 id={id} className="flex items-baseline gap-2.5 text-xl font-semibold uppercase tracking-wide sm:text-2xl">
        {title}
        {count !== undefined && <span className="font-mono text-sm tabular-nums text-muted">{count}</span>}
      </h2>
      {action}
    </div>
  );
}

/** Nothing here yet: a sticker, what is missing, and what to do about it. */
export function EmptyState({
  sticker,
  title,
  children,
  action,
}: {
  /** A sticker id. */
  sticker?: string;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      {sticker && <img src={stickerUrl(sticker)} alt="" width={112} height={112} loading="lazy" className="h-28 w-28" />}
      <p className="mt-3 font-display text-lg font-semibold uppercase tracking-wide">{title}</p>
      {children && <div className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
