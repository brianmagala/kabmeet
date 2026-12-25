import React, { useEffect, useRef, useState } from 'react';
import { Download, Gauge, LogIn, LogOut, Moon, UserPlus, type LucideIcon } from 'lucide-react';
import { useKabmeet } from '../../context/KabmeetContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import type { EngagementSummary } from '../../shared/engagement';
import { Button, Dialog } from '../ui';
import { PageLink } from './PageLink';
import { barPlaces, HEADER_PLACES, isOpen, maySee, MENU_PLACES, ROLE_NAMES } from './places';
import { ProfilePicture } from './ProfilePicture';

/**
 * The profile menu: a card under the picture on wide screens, a sheet from the bottom on phones, where it is also "More".
 * A real dialog, so the keyboard stays inside, Esc closes it and the button gets the focus back.
 */
export function AccountMenu({ open, onClose, streak }: { open: boolean; onClose: () => void; streak: EngagementSummary['streak'] | null }) {
  const { user, role, route, theme, toggleTheme, dataSaver, toggleDataSaver, logout } = useKabmeet();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guide, setGuide] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !open) return;
    const before = document.activeElement;
    if (!el.open) el.showModal();
    return () => {
      el.close();
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, [open]);

  // Pages with a place in the header on wide screens, but not in the bar of a phone.
  const onlyHere = HEADER_PLACES.filter((p) => maySee(p, role) && !barPlaces(role).includes(p));
  const roleName = role === 'MEMBER' && user?.universityId ? 'Student' : ROLE_NAMES[role];

  return (
    <>
      {open && (
        <dialog
          ref={ref}
          aria-label={user ? 'Your account and settings' : 'More pages and settings'}
          className="kab-menu"
          onCancel={(e) => {
            e.preventDefault();
            onClose();
          }}
          onMouseDown={(e) => {
            if (e.target === ref.current) onClose(); // the part around it
          }}
          onKeyDown={moveWithArrows}
        >
          {user ? (
            <div className="kab-menu-head">
              <ProfilePicture user={user} size={46} />
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-semibold leading-tight tracking-wide">{user.nickname?.trim() || user.fullName}</p>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {roleName}
                  {user.universityId && <span className="font-mono"> · {user.universityId}</span>}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 p-3">
              <PageLink to="auth" onClick={onClose} className="kab-btn kab-btn-primary h-11 px-4 text-sm">
                <LogIn className="h-4 w-4" strokeWidth={2} aria-hidden="true" /> Sign in
              </PageLink>
              <PageLink to="auth" onClick={onClose} className="kab-btn kab-btn-outline h-11 px-4 text-sm">
                <UserPlus className="h-4 w-4" strokeWidth={2} aria-hidden="true" /> Register
              </PageLink>
            </div>
          )}

          <nav aria-label="More pages" className="kab-menu-part">
            {onlyHere.map((p) => (
              <PageLink key={p.route} to={p.route} onClick={onClose} aria-current={isOpen(p, route) ? 'page' : undefined} className="kab-menu-item lg:hidden">
                <ItemIcon icon={p.icon} />
                {p.label}
                {p.route === 'streaks' && streak && streak.current > 0 && (
                  <span className="ml-auto font-mono text-xs tabular-nums text-muted">
                    {streak.current} {streak.current === 1 ? 'week' : 'weeks'}
                  </span>
                )}
              </PageLink>
            ))}
            {MENU_PLACES.filter((p) => maySee(p, role)).map((p) => (
              <PageLink key={p.route} to={p.route} onClick={onClose} aria-current={isOpen(p, route) ? 'page' : undefined} className="kab-menu-item">
                <ItemIcon icon={p.icon} />
                {p.label}
              </PageLink>
            ))}
          </nav>

          <div className="kab-menu-part">
            <Switch icon={Moon} label="Dark colours" on={theme === 'dark'} onToggle={toggleTheme} />
            <Switch icon={Gauge} label="Data saver" hint="Sound first, small video, no moving pictures" on={dataSaver} onToggle={toggleDataSaver} />
            {!isInstalled && (isInstallable || isIOS) && (
              <button
                type="button"
                className="kab-menu-item"
                onClick={() => {
                  onClose();
                  if (isInstallable) void install();
                  else setGuide(true);
                }}
              >
                <ItemIcon icon={Download} />
                Install the app
              </button>
            )}
          </div>

          {user && (
            <div className="kab-menu-part">
              <button
                type="button"
                className="kab-menu-item"
                onClick={() => {
                  onClose();
                  void logout();
                }}
              >
                <ItemIcon icon={LogOut} />
                Sign out
              </button>
            </div>
          )}
        </dialog>
      )}

      <Dialog open={guide} onClose={() => setGuide(false)} title="Install Kabmeet" width="26rem" footer={<Button onClick={() => setGuide(false)}>Got it</Button>}>
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          <li>
            Tap the <strong>Share</strong> button of Safari.
          </li>
          <li>
            Scroll down and tap <strong>Add to Home Screen</strong>.
          </li>
        </ol>
      </Dialog>
    </>
  );
}

function ItemIcon({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon className="h-[1.125rem] w-[1.125rem] shrink-0 text-(--accent-text)" strokeWidth={2} aria-hidden="true" />;
}

function Switch({ icon, label, hint, on, onToggle }: { icon: LucideIcon; label: string; hint?: string; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onToggle} className="kab-menu-item">
      <ItemIcon icon={icon} />
      <span className="min-w-0 flex-1">
        {label}
        {hint && <span className="block text-xs font-normal leading-snug text-muted">{hint}</span>}
      </span>
      <span aria-hidden="true" className="kab-toggle" />
    </button>
  );
}

/** Up, Down, Home and End walk through the menu. Tab works as everywhere. */
function moveWithArrows(e: React.KeyboardEvent<HTMLElement>) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('a[href], button')].filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
  if (items.length === 0) return;
  e.preventDefault();
  const at = items.indexOf(document.activeElement as HTMLElement);
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
  items[next].focus();
}
