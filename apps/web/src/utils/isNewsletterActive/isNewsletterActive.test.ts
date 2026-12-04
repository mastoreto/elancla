import { describe, expect, test } from 'bun:test';
import { SITE_FALLBACK } from '@ancla/content';
import { isNewsletterActive } from './isNewsletterActive';

const withStatus = (status: 'active' | 'maintenance' | 'outOfService') => ({
  sections: { ...SITE_FALLBACK.sections, newsletter: status },
});

describe('isNewsletterActive', () => {
  test('only an active section shows the newsletter', () => {
    expect(isNewsletterActive(withStatus('active'))).toBe(true);
    expect(isNewsletterActive(withStatus('maintenance'))).toBe(false);
    expect(isNewsletterActive(withStatus('outOfService'))).toBe(false);
  });

  test('the fallback keeps it hidden (no API, nothing to subscribe to)', () => {
    expect(isNewsletterActive(SITE_FALLBACK)).toBe(false);
  });
});
