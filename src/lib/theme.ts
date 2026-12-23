// Theme decisions, kept pure so they can be tested without a browser.

export type ThemeMode = 'light' | 'dark';

/** Returns the theme the user saved, or null when nothing valid was saved. */
export function savedThemeFrom(raw: string | null): ThemeMode | null {
  return raw === 'light' || raw === 'dark' ? raw : null;
}

/** Watch and Room default to dark; every other screen defaults to light. */
export function routeDefaultTheme(route: string): ThemeMode {
  return route === 'watch' || route === 'room' ? 'dark' : 'light';
}
