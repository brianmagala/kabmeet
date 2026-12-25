const COLORS = 11;

/** Each person's own colour, the same everywhere on the site. A CSS colour that is readable in both themes. */
export function nameColor(userId: string): string {
  let hash = 0;
  for (const char of userId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return `var(--name-${hash % COLORS})`;
}
