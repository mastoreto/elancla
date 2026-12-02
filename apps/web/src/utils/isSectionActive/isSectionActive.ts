import type { SiteConfig, SiteSectionKey } from '@ancla/content';

/**
 * Whether a section is fully on. Features that only make sense next to live content (the "we are
 * live" bar, chip and dialog, `/api/live`) use this one criterion: a section in maintenance or out
 * of service has nothing to link them to.
 */
export function isSectionActive(
  sections: SiteConfig['sections'],
  key: SiteSectionKey
): boolean {
  return sections[key] === 'active';
}
