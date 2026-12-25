import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { PillPulseButton } from '../KabmeetMoments';

const SIZES = { sm: 'h-9 px-3.5 text-xs', md: 'h-11 px-5 text-sm', lg: 'h-12 px-7 text-base' } as const;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** One 'primary' button for each group. 'danger' only for things that cannot be undone. */
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  size?: keyof typeof SIZES;
  icon?: LucideIcon;
  busy?: boolean;
  /** What the button says while it is busy: "Saving…" */
  busyLabel?: string;
}

/** Every button of the site. Busy blocks double clicks and says what is going on. */
export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  busy = false,
  busyLabel = 'Working…',
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <PillPulseButton
      {...rest}
      type={type}
      busy={busy}
      busyLabel={busyLabel}
      className={`kab-btn kab-btn-${variant} ${SIZES[size]} ${className}`}
    >
      {Icon && <Icon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />}
      {children}
    </PillPulseButton>
  );
}

/** A round button with only an icon. `label` is read out and shown as the tip, with the `shortcut` ("Ctrl+K") if there is one. */
export function IconButton({
  icon: Icon,
  label,
  shortcut,
  size = 'md',
  variant = 'ghost',
  className = '',
  type = 'button',
  ...rest
}: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  size?: 'sm' | 'md';
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
}) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      data-tip={label}
      data-keys={shortcut}
      className={`kab-btn kab-btn-${variant} shrink-0 ${size === 'sm' ? 'h-9 w-9' : 'h-11 w-11'} ${className}`}
    >
      <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
    </button>
  );
}
