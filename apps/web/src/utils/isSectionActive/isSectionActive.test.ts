import { describe, expect, test } from 'bun:test';
import { SITE_FALLBACK } from '@ancla/content';
import { isSectionActive } from './isSectionActive';

const sections = {
  ...SITE_FALLBACK.sections,
  blog: 'maintenance',
  sermons: 'outOfService',
  visit: 'active',
} as const;

describe('isSectionActive', () => {
  test('is true only for an active section', () => {
    expect(isSectionActive(sections, 'visit')).toBe(true);
    expect(isSectionActive(sections, 'blog')).toBe(false);
    expect(isSectionActive(sections, 'sermons')).toBe(false);
  });
});
