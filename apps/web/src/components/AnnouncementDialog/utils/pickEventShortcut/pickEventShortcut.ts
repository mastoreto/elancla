import type { PublicAnnouncement } from '@ancla/content';

export type EventTheme = Exclude<
  NonNullable<PublicAnnouncement['theme']>,
  'classic'
>;

export interface EventShortcut {
  theme: EventTheme;
  /** The announcement's button, raw (`announcementLink` localizes it). */
  button: NonNullable<PublicAnnouncement['button']>;
}

/**
 * The event the nav links to: the first current announcement (they come most important first)
 * dressed as an event and with a button. It lives exactly as long as that announcement, and does
 * not care whether the visitor closed the modal. Classic announcements never make a shortcut.
 */
export function pickEventShortcut(
  announcements: readonly PublicAnnouncement[]
): EventShortcut | null {
  for (const { theme, button } of announcements) {
    if (theme && theme !== 'classic' && button) return { theme, button };
  }
  return null;
}
