import type { AnnouncementSnapshot } from "@ancla/contracts";

/**
 * Whether the period of a published announcement covers `now`: `startsAt <= now < endsAt`.
 * Starting and expiring need no job: the public API filters with this on every read.
 */
export function isAnnouncementActive(
  { startsAt, endsAt }: Pick<AnnouncementSnapshot, "startsAt" | "endsAt">,
  now: Date,
): boolean {
  const instant = now.getTime();
  return Date.parse(startsAt) <= instant && instant < Date.parse(endsAt);
}
