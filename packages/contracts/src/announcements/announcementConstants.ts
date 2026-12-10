export const ANNOUNCEMENT_TITLE_MAX_LENGTH = 80;
/** Plain text, not rich text. */
export const ANNOUNCEMENT_BODY_MAX_LENGTH = 400;
export const ANNOUNCEMENT_BUTTON_LABEL_MAX_LENGTH = 40;
export const ANNOUNCEMENT_LINK_URL_MAX_LENGTH = 500;
export const ANNOUNCEMENT_PRIORITY_MIN = 0;
export const ANNOUNCEMENT_PRIORITY_MAX = 100;
export const ANNOUNCEMENT_PRIORITY_DEFAULT = 50;
/**
 * The look of an announcement on the web. Each event theme is drawn with that event's own design
 * (see apps/web/src/components/AnnouncementDialog/README.md); absent means `classic`.
 */
export const ANNOUNCEMENT_THEMES = [
  "classic",
  "christmas",
  "challenge",
] as const;
export type AnnouncementTheme = (typeof ANNOUNCEMENT_THEMES)[number];
/** The public API serves at most this many announcements at once. */
export const PUBLIC_ANNOUNCEMENTS_MAX_COUNT = 5;
