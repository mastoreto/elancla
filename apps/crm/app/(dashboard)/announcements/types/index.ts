/** What the editor needs to know about the organization: its languages and its time zone. */
export interface AnnouncementSite {
  locales: readonly string[];
  defaultLocale: string;
  /** IANA zone: the dates of the announcement are edited and shown on its wall clock. */
  timezone: string;
}
