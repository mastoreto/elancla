import {
  type AnnouncementSnapshot,
  announcementSnapshot,
} from "@ancla/contracts";

const DEFAULT_PERIOD_DAYS = 30;
const MS_PER_DAY = 86_400_000;

export interface AnnouncementDraftInput {
  /** The organization's default language: the only one the first draft is written in. */
  locale: string;
  title: string;
  now: Date;
}

/**
 * The first draft of an announcement: the title in the default language, an empty text, the
 * default priority and a period that starts now and lasts 30 days. The editor completes it.
 */
export function buildAnnouncementDraft({
  locale,
  title,
  now,
}: AnnouncementDraftInput): AnnouncementSnapshot {
  return announcementSnapshot.parse({
    startsAt: now.toISOString(),
    endsAt: new Date(
      now.getTime() + DEFAULT_PERIOD_DAYS * MS_PER_DAY,
    ).toISOString(),
    translations: { [locale]: { title, body: "" } },
  });
}
