import { AppShell } from './components/AppShell';
import { KabmeetProvider, useKabmeet } from './context/KabmeetContext';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { ClassesPage } from './pages/ClassesPage';
import { CommunitiesPage } from './pages/CommunitiesPage';
import { DeviceCheckPage } from './pages/DeviceCheckPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { EventPage } from './pages/EventPage';
import { EventsPage } from './pages/EventsPage';
import { KabstreamPage } from './pages/KabstreamPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { HostPanelPage } from './pages/HostPanelPage';
import { ProfilePage } from './pages/ProfilePage';
import { RoomPage } from './pages/RoomPage';
import { StreaksPage } from './pages/StreaksPage';
import { VerifyPage } from './pages/VerifyPage';
import { WatchPage } from './pages/WatchPage';

function KabmeetRouter() {
  const { route } = useKabmeet();
  // Public certificate check. Client-only because main has no URL router yet (Task 7).
  const verifyMatch = /^\/verify\/([A-Za-z0-9-]{3,40})\/?$/.exec(window.location.pathname);
  if (verifyMatch) return <VerifyPage code={verifyMatch[1].toUpperCase()} />;

  switch (route) {
    case 'discover':
      return <DiscoverPage />;
    case 'communities':
      return <CommunitiesPage />;
    case 'watch':
      return <WatchPage />;
    case 'room':
      return <RoomPage />;
    case 'classes':
      return <ClassesPage />;
    case 'host-panel':
      return <HostPanelPage />;
    case 'events':
      return <EventsPage />;
    case 'event':
      return <EventPage />;
    case 'kabstream':
      return <KabstreamPage />;
    case 'streaks':
      return <StreaksPage />;
    case 'check':
      return <DeviceCheckPage />;
    case 'leaderboard':
      return <LeaderboardPage />;
    case 'profile':
      return <ProfilePage />;
    case 'admin':
      return <AdminPage />;
    case 'auth':
      return <AuthPage />;
    default:
      return <DiscoverPage />;
  }
}

export default function App() {
  return (
    <KabmeetProvider>
      <AppShell>
        <KabmeetRouter />
      </AppShell>
    </KabmeetProvider>
  );
}
