import Link from 'next/link';
import { ArrowLeft, Construction } from 'lucide-react';

interface PhasePlaceholderProps {
  eyebrow: string;
  title: string;
  description: string;
  /** Roadmap phase from the README, e.g. "Phase 4". Omit when not yet scheduled. */
  phase?: string;
}

/**
 * Shared "coming soon" page body for routes that are linked in the shell
 * but not built yet. Replace each usage with the real feature as it lands.
 */
export function PhasePlaceholder({ eyebrow, title, description, phase }: PhasePlaceholderProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <section className="rounded-card border border-border bg-surface p-8 shadow-card sm:p-10">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-kab-blue dark:text-sun-yellow">
          {eyebrow}
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold uppercase tracking-wide text-indaba-deep-green dark:text-signal-green sm:text-4xl">
          {title}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">{description}</p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-pill border border-border px-3 py-1.5 text-xs font-medium text-muted">
            <Construction className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            {phase ? `Planned for ${phase}` : 'Not scheduled yet'}
          </span>
        </div>

        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-kab-blue underline-offset-4 hover:underline dark:text-sun-yellow"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          Back to Discover
        </Link>
      </section>
    </div>
  );
}
