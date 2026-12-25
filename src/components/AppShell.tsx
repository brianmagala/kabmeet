import React, { useState } from 'react';
import { useKabmeet } from '../context/KabmeetContext';
import { AccountMenu } from './frame/AccountMenu';
import { BottomBar } from './frame/BottomBar';
import { Header } from './frame/Header';
import { Notices } from './frame/Notices';
import { useStreak } from './frame/StreakPlace';
import { Tips } from './frame/Tips';
import { Toasts } from './frame/Toasts';
import { PushOptIn } from './PushOptIn';
import { SiteFooter } from './SiteFooter';

/** What stands around every page: header, bar on phones, menus, messages and footer. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { route } = useKabmeet();
  const [menuOpen, setMenuOpen] = useState(false);
  const streak = useStreak();
  const openMenu = () => setMenuOpen(true);
  // In a room the screen belongs to the class: no footer, and no bar over the controls.
  const inRoom = route === 'room';

  return (
    <div className="kab-shell flex min-h-dvh flex-col bg-background text-foreground" data-bar={!inRoom}>
      <a href="#main-content" className="kab-skip">
        Skip to content
      </a>
      <Header menuOpen={menuOpen} onMenu={openMenu} streak={streak} />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      {!inRoom && <SiteFooter />}
      {!inRoom && <BottomBar menuOpen={menuOpen} onMenu={openMenu} />}
      <AccountMenu open={menuOpen} onClose={() => setMenuOpen(false)} streak={streak} />
      <Notices />
      <PushOptIn />
      <Toasts />
      <Tips />
    </div>
  );
}
