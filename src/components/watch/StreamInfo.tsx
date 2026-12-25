import React, { useState } from 'react';
import { Flag } from 'lucide-react';
import { useKabmeet } from '../../context/KabmeetContext';
import { announceFollow } from '../../lib/push';
import type { Community, KabSession } from '../../types/kabmeet';
import { PillPulseButton } from '../KabmeetMoments';

/** What is on, under the player: title, club, host, follow and report. */
export function StreamInfo({
  session,
  community,
  onCommunityChange,
}: {
  session: KabSession;
  community: Community | null;
  onCommunityChange: (community: Community) => void;
}) {
  const { apiFetch, navigate, user, pushToast } = useKabmeet();
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [followingBusy, setFollowingBusy] = useState(false);
  const [reporting, setReporting] = useState(false);

  const handleFollowCommunity = async () => {
    if (!community || followingBusy) return;
    if (!user) {
      pushToast('Sign in to follow communities.', 'info');
      navigate('auth');
      return;
    }
    setFollowingBusy(true);
    try {
      const res = await apiFetch<{ isFollowing: boolean; memberCount: number }>(
        `/api/communities/${community.slug}/follow`,
        { method: 'POST' },
      );
      if (res.isFollowing) announceFollow();
      onCommunityChange({
        ...community,
        isFollowing: res.isFollowing,
        memberCount: res.memberCount,
      });
      pushToast(res.isFollowing ? `Following ${community.name}.` : 'Unfollowed.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not update follow.', 'error');
    } finally {
      setFollowingBusy(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportReason.trim() || reporting) return;
    setReporting(true);
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({ sessionId: session.id, reason: reportReason.trim() }),
      });
      setReportOpen(false);
      setReportReason('');
      pushToast('Report sent to moderators and admins.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not submit report.', 'error');
    } finally {
      setReporting(false);
    }
  };

  return (
    <>
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-wide sm:text-3xl">
              {session.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
              <button
                type="button"
                onClick={() =>
                  navigate('communities', { communitySlug: session.communitySlug })
                }
                className="font-semibold text-kab-blue hover:underline dark:text-signal-green"
              >
                {session.communityName}
              </button>
              <span aria-hidden="true">·</span>
              <span>Hosted by {session.hostName}</span>
              {community && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{community.memberCount} members</span>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {community && (
              <PillPulseButton
                type="button"
                onClick={handleFollowCommunity}
                busy={followingBusy}
                busyLabel="Updating..."
                className={`h-10 rounded-full px-5 text-xs font-semibold uppercase tracking-wider ${
                  community.isFollowing
                    ? 'bg-sun-yellow text-night-forest'
                    : 'bg-signal-green text-night-forest'
                }`}
              >
                {community.isFollowing ? 'Following' : 'Follow'}
              </PillPulseButton>
            )}
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  navigate('auth');
                  return;
                }
                setReportOpen(true);
              }}
              aria-label="Report session"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-muted hover:border-live-red hover:text-live-red"
            >
              <Flag className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted">{session.description}</p>
      </div>

      {reportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report session"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-border bg-surface-elevated p-6 text-foreground">
            <h2 className="font-display text-xl font-bold uppercase">Report an issue</h2>
            <p className="mt-1 text-xs text-muted">
              Reports go directly to Kabale University moderators and admins.
            </p>
            <form onSubmit={handleSubmitReport} className="mt-4 space-y-4">
              <textarea
                required
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe what happened..."
                className="w-full rounded-xl border border-border bg-background p-3 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="h-9 rounded-full border border-border px-4 text-xs font-semibold"
                >
                  Cancel
                </button>
                <PillPulseButton
                  type="submit"
                  busy={reporting}
                  busyLabel="Sending..."
                  className="h-9 rounded-full bg-live-red px-4 text-xs font-semibold text-white"
                >
                  Submit report
                </PillPulseButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
