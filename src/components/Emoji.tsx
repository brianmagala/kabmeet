/** An emoji used as content. Always paired with words, and labelled for screen readers (see PROMPT.md section 3). */
export function Emoji({ symbol, label }: { symbol: string; label: string }) {
  return (
    <span role="img" aria-label={label} title={label}>
      {symbol}
    </span>
  );
}
