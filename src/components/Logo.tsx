import { Radio } from 'lucide-react';

/** The Kabmeet or Kabstream mark with its name. The colour of the text comes from the place it stands in. */
export function Logo({ product = 'kabmeet', className = '' }: { product?: 'kabmeet' | 'kabstream'; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wider ${className}`}>
      <Radio className="h-5 w-5 text-signal-green" strokeWidth={2.25} aria-hidden="true" />
      {product === 'kabstream' ? 'Kabstream' : 'Kabmeet'}
    </span>
  );
}
