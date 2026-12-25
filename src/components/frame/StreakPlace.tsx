import { useEffect, useState } from 'react';
import { Flame } from 'lucide-react';
import { useKabmeet } from '../../context/KabmeetContext';
import type { EngagementSummary } from '../../shared/engagement';
import { PageLink } from './PageLink';

/** The weeks in a row, for the header and the profile menu. Null while it loads and for visitors. */
export function useStreak(): EngagementSummary['streak'] | null {
  const { user, route, apiFetch } = useKabmeet();
  const [streak, setStreak] = useState<EngagementSummary['streak'] | null>(null);
  const userId = user?.id;

  // Read again after a room, a stream or the streak page: that is where it changes.
  const place = route === 'room' || route === 'watch' || route === 'streaks' ? route : 'other';
  useEffect(() => {
    if (!userId) {
      setStreak(null);
      return;
    }
    let active = true;
    apiFetch<{ engagement: EngagementSummary }>('/api/engagement/me')
      .then((r) => active && setStreak(r.engagement.streak))
      .catch(() => {
        // The header does without it.
      });
    return () => {
      active = false;
    };
  }, [userId, place, apiFetch]);

  return streak;
}

/** The place of the streak chip in the header. The chip of the rewards part (components/rewards/StreakChip) goes in here. */
export function StreakPlace({ streak }: { streak: EngagementSummary['streak'] | null }) {
  if (!streak || streak.current === 0) return null;
  const weeks = `${streak.current} ${streak.current === 1 ? 'week' : 'weeks'} in a row`;
  return (
    <PageLink to="streaks" className="kab-streak" data-lit={streak.thisWeekDone} aria-label={`Your streak: ${weeks}`} data-tip={`${weeks}${streak.thisWeekDone ? '' : '. Join a class this week to keep it.'}`}>
      <Flame className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      <span className="font-mono text-sm font-medium tabular-nums">{streak.current}</span>
    </PageLink>
  );
}
