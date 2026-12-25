import { useLayoutEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: LucideIcon;
  count?: number;
}

/** Tabs with a pill that slides to the chosen one. Arrow keys move, as in every tab list. Scrolls sideways when narrow. */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  fill = false,
  className = '',
}: {
  tabs: ReadonlyArray<TabItem<T>>;
  value: T;
  onChange: (id: T) => void;
  /** Read out: what the tabs choose between. */
  label: string;
  /** Spread the tabs over the whole width. */
  fill?: boolean;
  className?: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = list.current?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth, h: el.offsetHeight });
    };
    measure();
    const watch = new ResizeObserver(measure);
    if (list.current) watch.observe(list.current);
    return () => watch.disconnect();
  }, [value, tabs]);

  const move = (step: number) => {
    const at = tabs.findIndex((t) => t.id === value);
    const next = tabs[(at + step + tabs.length) % tabs.length];
    if (!next) return;
    onChange(next.id);
    list.current?.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)?.focus();
  };

  return (
    <div
      ref={list}
      role="tablist"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') move(1);
        else if (e.key === 'ArrowLeft') move(-1);
        else return;
        e.preventDefault();
      }}
      className={`relative flex overflow-x-auto rounded-full border border-border bg-background/60 [scrollbar-width:none] ${fill ? 'w-full' : 'w-fit max-w-full'} ${className}`}
    >
      {pill && (
        <span
          aria-hidden="true"
          className="kab-tab-pill"
          style={{ width: pill.w, height: pill.h, transform: `translateX(${pill.x}px)` }}
        />
      )}
      {tabs.map(({ id, label: text, icon: Icon, count }) => (
        <button
          key={id}
          type="button"
          role="tab"
          data-tab={id}
          aria-selected={id === value}
          tabIndex={id === value ? 0 : -1}
          onClick={() => onChange(id)}
          className={`kab-tab h-10 px-4 text-xs ${fill ? 'flex-1' : ''}`}
        >
          {Icon && <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
          {text}
          {count !== undefined && <span className="font-mono tabular-nums opacity-75">{count}</span>}
        </button>
      ))}
    </div>
  );
}
