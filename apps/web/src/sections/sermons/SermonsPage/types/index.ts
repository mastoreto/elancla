import type { PublicSermonCover } from '@ancla/content';

/** A sermon of the list, with everything already formatted and localized for the card. */
export interface SermonCardView {
  slug: string;
  title: string;
  dateLabel: string;
  durationLabel: string | null;
  preacher: string | null;
  seriesSlug: string | null;
  seriesTitle: string | null;
  /** Localized references (`Juan 3:16-18`). */
  passages: string[];
  /** Codes of the cited books, for the book filter. */
  bookCodes: string[];
  cover: PublicSermonCover | null;
  /** Plain text the search box matches against. */
  searchText: string;
}

/** The sermon shown in the player when the church is not streaming. */
export interface FeaturedSermonView {
  videoId: string;
  title: string;
  dateLabel: string;
  href: string;
}

/** The stream that is on air right now. */
export interface LiveStreamView {
  videoId: string;
  title: string;
}

export interface FilterOption {
  value: string;
  label: string;
}
