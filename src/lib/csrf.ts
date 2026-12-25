/** Reads the CSRF value the server put in a cookie. It is not secret: it only proves the request came from our own pages. */
export function readCsrfToken(): string | null {
  const match = document.cookie.split('; ').find((c) => c.startsWith('kab_csrf='));
  return match ? decodeURIComponent(match.slice('kab_csrf='.length)) : null;
}
