// Dark mode rules: a saved choice wins, otherwise the screen decides.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { routeDefaultTheme, savedThemeFrom } from '../src/lib/theme';

describe('savedThemeFrom', () => {
  test('returns a valid saved theme', () => {
    assert.equal(savedThemeFrom('dark'), 'dark');
    assert.equal(savedThemeFrom('light'), 'light');
  });

  test('ignores missing or invalid values', () => {
    assert.equal(savedThemeFrom(null), null);
    assert.equal(savedThemeFrom(''), null);
    assert.equal(savedThemeFrom('DARK'), null);
    assert.equal(savedThemeFrom('{"theme":"dark"}'), null);
  });
});

describe('routeDefaultTheme', () => {
  test('Watch and Room default to dark', () => {
    assert.equal(routeDefaultTheme('watch'), 'dark');
    assert.equal(routeDefaultTheme('room'), 'dark');
  });

  test('every other screen defaults to light', () => {
    for (const route of ['discover', 'communities', 'classes', 'profile', 'admin', 'auth', 'event']) {
      assert.equal(routeDefaultTheme(route), 'light', route);
    }
  });
});
