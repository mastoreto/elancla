import type { PublicAnnouncement } from '@ancla/content';
import ChallengeAnnouncement, {
  CHALLENGE_BACKDROP,
  ChallengeShortcut,
} from 'src/sections/challenge/ChallengeAnnouncement';
import ChristmasAnnouncement, {
  CHRISTMAS_BACKDROP,
  ChristmasShortcut,
} from 'src/sections/christmas/ChristmasAnnouncement';
import type { EventTheme } from '../utils';
import ClassicAnnouncement, { CLASSIC_BACKDROP } from './ClassicAnnouncement';

type AnnouncementTheme = NonNullable<PublicAnnouncement['theme']>;

/**
 * How each theme the CRM offers is drawn. `satisfies` makes a theme added to `ANNOUNCEMENT_THEMES`
 * without its design here a type error (see ../README.md).
 */
export const ANNOUNCEMENT_THEME_VIEWS = {
  classic: { Content: ClassicAnnouncement, backdrop: CLASSIC_BACKDROP },
  christmas: { Content: ChristmasAnnouncement, backdrop: CHRISTMAS_BACKDROP },
  challenge: { Content: ChallengeAnnouncement, backdrop: CHALLENGE_BACKDROP },
} satisfies Record<AnnouncementTheme, { Content: unknown; backdrop: string }>;

/**
 * The nav pill of each event theme, shown while its announcement is current (pickEventShortcut).
 * Classic announcements have none.
 */
export const EVENT_SHORTCUTS = {
  christmas: ChristmasShortcut,
  challenge: ChallengeShortcut,
} satisfies Record<EventTheme, unknown>;
