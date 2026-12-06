/** What the challenge screens need to know about the organization. */
export interface ChallengeSite {
  locales: readonly string[];
  defaultLocale: string;
  /** IANA zone: the publication dates are edited on its wall clock. */
  timezone: string;
}

/** A person with the devotional-author role, for the selects and the list. */
export interface AuthorOption {
  id: string;
  name: string;
}
