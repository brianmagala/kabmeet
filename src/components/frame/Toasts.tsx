import { useEffect, useRef, useState } from 'react';
import { Check, Info, TriangleAlert, X } from 'lucide-react';
import { useKabmeet, type ToastItem } from '../../context/KabmeetContext';

const TIME_MS = { success: 4500, info: 5000, error: 8000 } as const;
const LEAVE_MS = 200;
const ICONS = { success: Check, info: Info, error: TriangleAlert } as const;

/** Short messages at the edge of the screen. They wait while somebody points at them, and mistakes stay longer. */
export function Toasts() {
  const { toasts } = useKabmeet();
  return (
    <div aria-live="polite" aria-relevant="additions" className="kab-toasts">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} />
      ))}
    </div>
  );
}

function Toast({ toast }: { toast: ToastItem }) {
  const { dismissToast } = useKabmeet();
  const [held, setHeld] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const left = useRef<number>(TIME_MS[toast.tone]);
  const Icon = ICONS[toast.tone];

  useEffect(() => {
    if (held || leaving) return;
    const started = Date.now();
    const timer = window.setTimeout(() => setLeaving(true), left.current);
    return () => {
      window.clearTimeout(timer);
      left.current = Math.max(1200, left.current - (Date.now() - started));
    };
  }, [held, leaving]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => dismissToast(toast.id), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [leaving, dismissToast, toast.id]);

  return (
    <div
      role={toast.tone === 'error' ? 'alert' : undefined}
      className="kab-toast"
      data-tone={toast.tone}
      data-leaving={leaving}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <Icon className="kab-toast-icon" strokeWidth={2.25} aria-hidden="true" />
      <span className="min-w-0 flex-1 py-3 text-sm leading-snug">{toast.message}</span>
      <button type="button" onClick={() => setLeaving(true)} aria-label="Close this message" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:text-foreground">
        <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </button>
      <span aria-hidden="true" className="kab-toast-time" style={{ animationDuration: `${TIME_MS[toast.tone]}ms` }} />
    </div>
  );
}
