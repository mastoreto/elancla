import type { PublicAnnouncement } from '@ancla/content';
import type { Locale } from 'src/i18n/config';
import { localizePath } from 'src/i18n/utils';

interface AnnouncementLink {
  label: string;
  href: string;
  target?: '_blank';
  rel?: string;
}

/** The button of an announcement: internal routes in the visitor's language, https in a new tab. */
export function announcementLink(
  button: PublicAnnouncement['button'],
  locale: Locale
): AnnouncementLink | null {
  if (!button) return null;
  if (/^https:/i.test(button.href)) {
    return {
      label: button.label,
      href: button.href,
      target: '_blank',
      rel: 'noopener noreferrer',
    };
  }
  return { label: button.label, href: localizePath(button.href, locale) };
}
