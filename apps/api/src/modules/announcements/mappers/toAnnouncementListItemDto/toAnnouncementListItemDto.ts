import type {
  AnnouncementListItemDto,
  AnnouncementSnapshot,
} from "@ancla/contracts";
import { type RevisionRow, toRevisionSummaryDto } from "../../../editorial";
import { resolveAnnouncementStatus } from "../../domain";

interface AnnouncementListInput {
  id: string;
  defaultLocale: string;
  live: RevisionRow | null;
  working: RevisionRow | null;
  now: Date;
}

const snapshotOf = (revision: RevisionRow): AnnouncementSnapshot =>
  revision.snapshot as unknown as AnnouncementSnapshot;

/**
 * The status is the one the public sees (from the live revision); the content columns come from
 * the revision being edited, which wins over the published one: it is what the CRM list shows.
 */
export function toAnnouncementListItemDto({
  id,
  defaultLocale,
  live,
  working,
  now,
}: AnnouncementListInput): AnnouncementListItemDto {
  const current = working ?? live;
  const snapshot = current ? snapshotOf(current) : undefined;
  return {
    id,
    status: resolveAnnouncementStatus({
      live: live ? { state: live.state, snapshot: snapshotOf(live) } : null,
      working,
      now,
    }),
    title: snapshot?.translations[defaultLocale]?.title ?? null,
    startsAt: snapshot?.startsAt ?? null,
    endsAt: snapshot?.endsAt ?? null,
    priority: snapshot?.priority ?? null,
    live: live ? toRevisionSummaryDto(live) : null,
    working: working ? toRevisionSummaryDto(working) : null,
  };
}
