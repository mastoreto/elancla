import type { PublicAnnouncement } from '@ancla/content';
import type { Locale } from 'src/i18n/config';

/** What every announcement theme receives: the same data, drawn its own way. */
export interface AnnouncementThemeProps {
  announcement: PublicAnnouncement;
  locale: Locale;
  /** Id for the title: the <dialog> is labelled by it. */
  titleId: string;
}

/** What every event shortcut (the nav pill that outlives the modal) receives. */
export interface EventShortcutProps {
  href: string;
  target?: '_blank';
  rel?: string;
  locale: Locale;
  class?: string;
}
