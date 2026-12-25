import React, { useId } from 'react';
import { Search, X, type LucideIcon } from 'lucide-react';
import { nameColor } from '../../lib/nameColor';

const CHIP = {
  neutral: 'border-border bg-background/70 text-muted',
  green: 'border-transparent bg-signal-green text-night-forest',
  yellow: 'border-transparent bg-sun-yellow text-night-forest',
  amber: 'border-transparent bg-amber-gold text-night-forest',
  blue: 'border-transparent bg-kab-blue text-white',
  live: 'border-transparent bg-live-red text-white',
} as const;

/** A small label. `live` only for things that are live now. */
export function Chip({
  tone = 'neutral',
  icon: Icon,
  children,
  className = '',
}: {
  tone?: keyof typeof CHIP;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${CHIP[tone]} ${className}`}
    >
      {Icon && <Icon className="h-3 w-3" strokeWidth={2.25} aria-hidden="true" />}
      {children}
    </span>
  );
}

/** Initials on the person's own colour. The name must stand next to it, so this is hidden from screen readers. */
export function Avatar({ userId, name, size = 36 }: { userId: string; name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full border font-display font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        color: nameColor(userId),
        borderColor: nameColor(userId),
        background: `color-mix(in srgb, ${nameColor(userId)} 14%, var(--bg-surface))`,
      }}
    >
      {initials || '?'}
    </span>
  );
}

/** A search box. `label` is read out; the text inside it is only an example. */
export function SearchField({
  label,
  value,
  onChange,
  placeholder,
  className = '',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-full border border-border bg-surface pl-11 pr-11 text-base text-foreground placeholder:text-muted sm:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear the search"
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** How much of something is done. */
export function Meter({ value, max, label, className = '' }: { value: number; max: number; label: string; className?: string }) {
  const part = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`h-2 overflow-hidden rounded-full bg-border ${className}`}
    >
      <div className="h-full origin-left rounded-full bg-signal-green transition-transform duration-300" style={{ transform: `scaleX(${part})` }} />
    </div>
  );
}
