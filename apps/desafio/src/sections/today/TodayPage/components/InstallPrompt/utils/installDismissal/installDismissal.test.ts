import { describe, expect, test } from 'bun:test';
import { INSTALL_DISMISSAL_DAYS, isInstallDismissed } from './installDismissal';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2027, 0, 15);

describe('isInstallDismissed', () => {
  test('shows the suggestion when it was never closed or the value is broken', () => {
    expect(isInstallDismissed(null, NOW)).toBe(false);
    expect(isInstallDismissed('yes', NOW)).toBe(false);
  });

  test('keeps it hidden for the dismissal window', () => {
    expect(isInstallDismissed(String(NOW - DAY_MS), NOW)).toBe(true);
  });

  test('brings it back once the window is over', () => {
    const expired = NOW - INSTALL_DISMISSAL_DAYS * DAY_MS;
    expect(isInstallDismissed(String(expired), NOW)).toBe(false);
  });
});
