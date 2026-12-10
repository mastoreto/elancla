import type { PublicAnnouncement } from '@ancla/content';
import ChallengeAnnouncement, {
  CHALLENGE_BACKDROP,
} from 'src/sections/challenge/ChallengeAnnouncement';
import ChristmasAnnouncement, {
  CHRISTMAS_BACKDROP,
} from 'src/sections/christmas/ChristmasAnnouncement';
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
