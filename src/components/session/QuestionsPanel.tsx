import React, { useState } from 'react';
import { ThumbsUp } from 'lucide-react';
import { useKabmeet } from '../../context/KabmeetContext';
import type { SessionRealtimeState } from '../../types/kabmeet';

/** Questions for the speaker, the most wanted first. Fills the height it is given. */
export function QuestionsPanel({
  state,
  emit,
  isStaff,
}: {
  state: SessionRealtimeState | null;
  emit: (event: string, payload?: Record<string, unknown>) => void;
  isStaff: boolean;
}) {
  const { role, navigate } = useKabmeet();
  const [qaInput, setQaInput] = useState('');

  const handleSendQa = (e: React.FormEvent) => {
    e.preventDefault();
    if (role === 'VISITOR') {
      navigate('auth');
      return;
    }
    if (!qaInput.trim()) return;
    emit('qa:ask', { text: qaInput.trim() });
    setQaInput('');
  };

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-hidden">
      <form onSubmit={handleSendQa} className="flex gap-2">
        <input
          type="text"
          value={qaInput}
          onChange={(e) => setQaInput(e.target.value)}
          placeholder="Ask the speaker a question..."
          className="h-10 flex-1 rounded-full border border-border bg-background px-3.5 text-xs text-foreground"
        />
        <button
          type="submit"
          className="h-10 rounded-full bg-signal-green px-4 text-xs font-semibold text-night-forest"
        >
          Ask
        </button>
      </form>

      <div className="flex-1 space-y-2.5 overflow-y-auto">
        {(state?.questions ?? []).length === 0 ? (
          <p className="py-10 text-center text-xs text-muted">
            No questions yet. Ask the first question for the speaker.
          </p>
        ) : (
          [...(state?.questions ?? [])]
            .sort((a, b) => b.upvoterIds.length - a.upvoterIds.length)
            .map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-border bg-background p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-muted">{q.authorName}</span>
                  {q.answered && (
                    <span className="rounded-full bg-signal-green px-2 py-0.5 text-[10px] font-bold text-night-forest">
                      Answered
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-foreground">{q.text}</p>
                <div className="mt-2.5 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => emit('qa:upvote', { questionId: q.id })}
                    className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold hover:border-amber-gold"
                  >
                    <ThumbsUp className="h-3 w-3" />
                    <span className="font-mono tabular-nums">{q.upvoterIds.length}</span>
                  </button>
                  {isStaff && (
                    <button
                      type="button"
                      onClick={() => emit('qa:answer', { questionId: q.id })}
                      className="text-[11px] font-semibold text-kab-blue hover:underline dark:text-signal-green"
                    >
                      {q.answered ? 'Reopen' : 'Mark answered'}
                    </button>
                  )}
                </div>
              </div>
            ))
        )}
      </div>
    </div>
  );
}
