import type { SiteConfig } from '@ancla/content';

/**
 * Whether the newsletter card and its links are shown. Only `active` counts: in maintenance the
 * sign-up is paused too, so there is nothing to subscribe to.
 */
export function isNewsletterActive({
  sections,
}: Pick<SiteConfig, 'sections'>): boolean {
  return sections.newsletter === 'active';
}
