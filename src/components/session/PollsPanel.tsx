import React, { useState } from 'react';
import { useKabmeet } from '../../context/KabmeetContext';
import { MOMENTS } from '../../lib/microcopy';
import type { SessionRealtimeState } from '../../types/kabmeet';

/** Live polls: the organizer starts them, everybody votes. Fills the height it is given. */
export function PollsPanel({
  state,
  emit,
  isStaff,
}: {
  state: SessionRealtimeState | null;
  emit: (event: string, payload?: Record<string, unknown>) => void;
  isStaff: boolean;
}) {
  const { user, role, navigate, pushToast } = useKabmeet();
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptionsInput, setPollOptionsInput] = useState('Yes, let us do it\nNeeds more time');
  const canParticipate = role !== 'VISITOR';

  const handleCreatePoll = (e: React.FormEvent) => {
    e.preventDefault();
    const options = pollOptionsInput
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!pollQuestion.trim() || options.length < 2) {
      pushToast('Enter a question and at least 2 poll options.', 'error');
      return;
    }
    emit('poll:create', { question: pollQuestion.trim(), options });
    setPollQuestion('');
  };

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
      {isStaff && (
        <form
          onSubmit={handleCreatePoll}
          className="space-y-2 rounded-xl border border-border bg-background p-3"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Launch live poll
          </p>
          <input
            type="text"
            value={pollQuestion}
            onChange={(e) => setPollQuestion(e.target.value)}
            placeholder="Poll question"
            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs"
          />
          <textarea
            rows={2}
            value={pollOptionsInput}
            onChange={(e) => setPollOptionsInput(e.target.value)}
            placeholder="One option per line"
            className="w-full rounded-lg border border-border bg-surface p-2 text-xs"
          />
          <button
            type="submit"
            className="h-8 rounded-full bg-signal-green px-4 text-xs font-semibold text-night-forest"
          >
            Start poll
          </button>
        </form>
      )}

      {(state?.polls ?? []).length === 0 ? (
        <p className="py-10 text-center text-xs text-muted">
          No active polls in this session yet.
        </p>
      ) : (
        (state?.polls ?? []).map((poll) => {
          const totalVotes = poll.options.reduce(
            (sum, o) => sum + o.voterIds.length,
            0,
          );
          return (
            <div
              key={poll.id}
              className="space-y-2 rounded-xl border border-border bg-background p-3.5"
            >
              <h3 className="text-xs font-semibold text-foreground">{poll.question}</h3>
              <div className="space-y-1.5">
                {poll.options.map((opt) => {
                  const pct =
                    totalVotes > 0
                      ? Math.round((opt.voterIds.length / totalVotes) * 100)
                      : 0;
                  const voted = Boolean(user && opt.voterIds.includes(user.id));
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        if (!canParticipate) {
                          navigate('auth');
                          return;
                        }
                        emit('poll:vote', { pollId: poll.id, optionId: opt.id });
                        pushToast(`${MOMENTS.voteCounted} ✅`, 'success');
                      }}
                      className={`relative w-full overflow-hidden rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        voted
                          ? 'border-signal-green bg-signal-green/15'
                          : 'border-border bg-surface hover:border-amber-gold'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{opt.label}</span>
                        <span className="font-mono tabular-nums text-muted">
                          {pct}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="font-mono text-[11px] tabular-nums text-muted">
                {totalVotes} total votes
              </p>
            </div>
          );
        })
      )}
    </div>
  );
}
