import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Button';

/** A window over the page. The browser keeps the keyboard inside it, and Esc closes it. On phones it is a sheet. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  width = '32rem',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** The buttons, always in sight. */
  footer?: React.ReactNode;
  width?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el || !open) return;
    const before = document.activeElement;
    if (!el.open) el.showModal();
    return () => {
      el.close();
      if (before instanceof HTMLElement) before.focus({ preventScroll: true }); // back to the button that opened it
    };
  }, [open]);

  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="kab-dialog"
      style={{ '--dialog-width': width } as React.CSSProperties}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose(); // the dark part around it
      }}
    >
      <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <h2 id={titleId} className="text-lg font-semibold uppercase tracking-wide">
          {title}
        </h2>
        <IconButton icon={X} label="Close" size="sm" onClick={onClose} />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      {footer && <footer className="flex flex-wrap justify-end gap-2.5 border-t border-border px-5 py-3.5">{footer}</footer>}
    </dialog>
  );
}
