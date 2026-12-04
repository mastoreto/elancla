import type {
  AnnouncementSnapshot,
  AnnouncementStatus,
} from "@ancla/contracts";
import { isAnnouncementActive } from "../isAnnouncementActive";

export interface AnnouncementRevisionState {
  /** Editorial state, as the engine stores it. */
  state: string;
  snapshot: Pick<AnnouncementSnapshot, "startsAt" | "endsAt">;
}

export interface AnnouncementStatusInput {
  live: AnnouncementRevisionState | null;
  working: Pick<AnnouncementRevisionState, "state"> | null;
  now: Date;
}

function periodStatus(
  { startsAt, endsAt }: Pick<AnnouncementSnapshot, "startsAt" | "endsAt">,
  now: Date,
): AnnouncementStatus {
  if (isAnnouncementActive({ startsAt, endsAt }, now)) return "active";
  return now.getTime() < Date.parse(startsAt) ? "scheduled" : "expired";
}

/**
 * What the CRM list shows for an announcement. With a live revision it says what the public sees:
 * `paused`, or for a published one where `now` falls in its period. Without one, the working
 * revision: `in_review`, or `draft` (a draft, changes requested, or no revision yet).
 */
export function resolveAnnouncementStatus({
  live,
  working,
  now,
}: AnnouncementStatusInput): AnnouncementStatus {
  if (live) {
    return live.state === "PAUSED"
      ? "paused"
      : periodStatus(live.snapshot, now);
  }
  return working?.state === "IN_REVIEW" ? "in_review" : "draft";
}
