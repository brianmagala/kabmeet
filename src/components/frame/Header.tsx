import { useLayoutEffect, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useKabmeet } from '../../context/KabmeetContext';
import { useLoadingStage } from '../../hooks/useLoadingStage';
import type { EngagementSummary } from '../../shared/engagement';
import { TopThread } from '../KabmeetLoader';
import { Logo } from '../Logo';
import { NotificationBell } from '../NotificationBell';
import { Button, IconButton } from '../ui';
import { PageLink } from './PageLink';
import { HEADER_PLACES, isOpen, maySee } from './places';
import { ProfilePicture } from './ProfilePicture';
import { StreakPlace } from './StreakPlace';

export function Header({ menuOpen, onMenu, streak }: { menuOpen: boolean; onMenu: () => void; streak: EngagementSummary['streak'] | null }) {
  const { user, authLoading, navigate, isNavigating, pendingRequests, isSlowNetwork } = useKabmeet();
  // A line that flashes with every small request is noise, so it only runs when somebody waits.
  const waiting = useLoadingStage(pendingRequests > 0) >= 1;

  return (
    <header className="kab-header sticky top-0 z-40">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:h-16 sm:px-6 lg:gap-6 lg:px-8">
        <PageLink to="discover" aria-label="Kabmeet, home page" className="kab-logo-link -ml-1 inline-flex h-11 shrink-0 items-center rounded-lg px-1">
          <Logo className="text-xl sm:text-2xl" />
        </PageLink>

        <MainNav />

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          {authLoading ? (
            <span className="h-10 w-10" />
          ) : user ? (
            <>
              <StreakPlace streak={streak} />
              <NotificationBell />
              <button
                type="button"
                onClick={onMenu}
                aria-haspopup="dialog"
                aria-expanded={menuOpen}
                aria-label="Your account and settings"
                data-tip="Your account"
                className="kab-avatar-button"
              >
                <ProfilePicture user={user} size={32} />
              </button>
            </>
          ) : (
            <>
              <IconButton icon={SlidersHorizontal} label="Settings" onClick={onMenu} aria-haspopup="dialog" aria-expanded={menuOpen} className="max-lg:hidden" />
              <Button size="sm" className="h-10" onClick={() => navigate('auth')}>
                Sign in
              </Button>
            </>
          )}
        </div>
      </div>
      <TopThread active={isNavigating || waiting} slow={waiting && isSlowNetwork} />
    </header>
  );
}

/** The row of pages from 1024 px. The thin edge of the header lights up under the open page and slides to the next one. */
function MainNav() {
  const { route, role } = useKabmeet();
  const places = HEADER_PLACES.filter((p) => maySee(p, role));
  const rowRef = useRef<HTMLElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const [known, setKnown] = useState(false);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const place = () => {
      const line = lineRef.current;
      const word = row.querySelector<HTMLElement>('[aria-current="page"] > span');
      if (!line) return;
      line.style.opacity = word ? '1' : '0';
      if (!word) return;
      line.style.transform = `translateX(${word.offsetLeft}px) scaleX(${word.offsetWidth / 100})`;
      setKnown(true);
    };
    place();
    const watch = new ResizeObserver(place); // the font arrives, or the window changes
    watch.observe(row);
    return () => watch.disconnect();
  }, [route, role]);

  return (
    <nav ref={rowRef} aria-label="Main" className="relative hidden h-full lg:flex">
      {places.map((p) => (
        <PageLink key={p.route} to={p.route} aria-current={isOpen(p, route) ? 'page' : undefined} className="kab-nav-link">
          <span>{p.label}</span>
        </PageLink>
      ))}
      <span ref={lineRef} aria-hidden="true" className="kab-nav-line" data-moves={known} />
    </nav>
  );
}
