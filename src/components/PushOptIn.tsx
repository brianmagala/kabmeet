import { useEffect, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { useKabmeet } from '../context/KabmeetContext';
import { enablePush, pushSupported } from '../lib/push';
import type { NotificationConfig } from '../shared/notifications';
import { Button, IconButton } from './ui';

const ASKED_KEY = 'kab_push_asked';

const wasAsked = (): boolean => {
  try {
    return localStorage.getItem(ASKED_KEY) === '1';
  } catch {
    return false;
  }
};
const markAsked = () => {
  try {
    localStorage.setItem(ASKED_KEY, '1');
  } catch {
    /* private window: we may ask again next time, which is fine */
  }
};

/**
 * Shown once, right after a person follows a club for the first time. It is our own card first;
 * the browser's permission box only appears if they tap "Turn on". Never shown on first load.
 */
export function PushOptIn() {
  const { apiFetch, pushToast, user } = useKabmeet();
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<NotificationConfig | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    const onFollowed = async () => {
      if (wasAsked() || !pushSupported() || Notification.permission !== 'default') return;
      try {
        const cfg = await apiFetch<NotificationConfig>('/api/notifications/settings');
        if (!cfg.pushEnabled || !cfg.publicKey) return; // server has no push keys: nothing to offer
        setConfig(cfg);
        setVisible(true);
      } catch {
        /* the bell still works */
      }
    };
    window.addEventListener('kabmeet:followed', onFollowed);
    return () => window.removeEventListener('kabmeet:followed', onFollowed);
  }, [user, apiFetch]);

  if (!visible || !config?.publicKey) return null;

  const dismiss = () => {
    markAsked();
    setVisible(false);
  };

  const turnOn = async () => {
    setBusy(true);
    const result = await enablePush(config.publicKey!, (url, body) => apiFetch(url, { method: 'POST', body: JSON.stringify(body) }));
    markAsked();
    setBusy(false);
    setVisible(false);
    if (result === 'on') pushToast('Done. We will nudge you when a club you follow goes live.', 'success');
    else if (result === 'denied') pushToast('No problem. The bell in the header will still show everything.', 'info');
    else pushToast('Could not turn on phone alerts here. The bell still works.', 'info');
  };

  return (
    <div role="dialog" aria-label="Get a nudge when clubs go live" className="kab-pop fixed inset-x-3 bottom-[calc(var(--bar-h)+1rem)] z-50 p-4 sm:left-auto sm:right-6 sm:w-96">
      <div className="flex items-start gap-3">
        <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-(--streak)" strokeWidth={2} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Want a nudge when this club goes live?</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">A short message comes to this device. You choose which ones, and quiet hours, in your profile.</p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" busy={busy} busyLabel="Turning on…" onClick={() => void turnOn()}>
              Turn on
            </Button>
            <Button size="sm" variant="outline" onClick={dismiss}>
              Not now
            </Button>
          </div>
        </div>
        <IconButton icon={X} label="Close" size="sm" className="-mr-1.5 -mt-1.5" onClick={dismiss} />
      </div>
    </div>
  );
}
