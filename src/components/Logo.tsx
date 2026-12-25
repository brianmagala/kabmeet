/*
 * The mark: the crowned crane as a terminal prompt. The crest is the live signal, the beak is the `>`.
 * In Kabstream the same beak is filled and becomes a play button. The drawing lives here and in public/icon.svg,
 * and scripts/make-icons.mjs makes the app icons from it. Change it in this file first.
 */
const FEATHER = 'M-2.4-18.8L-5.1-27.9A5.1 5.1 0 0 1 5.1-27.9L2.4-18.8A2.4 2.4 0 0 1-2.4-18.8Z';
const FEATHER_ANGLES = [-110, -76, -42, -8];

type Product = 'kabmeet' | 'kabstream';

/** Only the mark. `mono` draws it in the colour of the text, for places with one colour. */
export function LogoMark({ product = 'kabmeet', mono = false, className = 'h-8 w-8' }: { product?: Product; mono?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`kab-mark shrink-0 ${mono ? 'kab-mark-mono' : ''} ${className}`}>
      <g className="kab-mark-crest">
        {FEATHER_ANGLES.map((angle) => (
          <g key={angle} transform={`translate(36.4 40) rotate(${angle})`}>
            <path d={FEATHER} />
          </g>
        ))}
      </g>
      {product === 'kabstream' ? (
        <path className="kab-mark-beak kab-mark-play" d="M34.2 28.5L55.2 40L34.2 51.5Z" />
      ) : (
        <>
          <path className="kab-mark-beak" d="M34.2 28.5L55.2 40L34.2 51.5" />
          <circle className="kab-mark-eye" cx="34.6" cy="40" r="4.4" />
        </>
      )}
    </svg>
  );
}

/** The mark with the name. The size of the text sets the size of the mark. */
export function Logo({ product = 'kabmeet', className = '' }: { product?: Product; className?: string }) {
  return (
    <span className={`kab-logo inline-flex items-center whitespace-nowrap font-display text-2xl font-bold uppercase ${className}`}>
      <LogoMark product={product} className="h-[1.55em] w-[1.55em]" />
      <span>
        Kab<span className="text-(--accent-text)">{product === 'kabstream' ? 'stream' : 'meet'}</span>
      </span>
    </span>
  );
}
