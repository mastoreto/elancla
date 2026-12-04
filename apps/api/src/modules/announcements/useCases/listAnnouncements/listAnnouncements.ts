import type {
  AnnouncementListDto,
  AnnouncementListItemDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { listCurrentRevisionRows, type RevisionRow } from "../../../editorial";
import { findOrganizationSermonConfig } from "../../../sermons";
import { listAnnouncementRows } from "../../data";
import { toAnnouncementListItemDto } from "../../mappers";

const LIVE_STATES = ["PUBLISHED", "PAUSED"];

function groupByEntity(revisions: RevisionRow[]): Map<string, RevisionRow[]> {
  const byEntity = new Map<string, RevisionRow[]>();
  for (const revision of revisions) {
    byEntity.set(revision.entityId, [
      ...(byEntity.get(revision.entityId) ?? []),
      revision,
    ]);
  }
  return byEntity;
}

/** The latest start first; an announcement with no content yet goes last. */
const byStartDescending = (
  a: AnnouncementListItemDto,
  b: AnnouncementListItemDto,
): number => (b.startsAt ?? "").localeCompare(a.startsAt ?? "");

/**
 * Every announcement with its live and working revision and its status at `now`, in a fixed
 * number of queries whatever the count.
 */
export async function listAnnouncements(
  organizationId: string,
  now: Date = new Date(),
): Promise<AnnouncementListDto> {
  const config = await findOrganizationSermonConfig(db, organizationId);
  const defaultLocale = config?.defaultLocale ?? "";
  const [rows, revisions] = await Promise.all([
    listAnnouncementRows(organizationId),
    listCurrentRevisionRows(organizationId, "ANNOUNCEMENT"),
  ]);
  const byEntity = groupByEntity(revisions);

  const items = rows.map(({ id }) => {
    const own = byEntity.get(id) ?? [];
    return toAnnouncementListItemDto({
      id,
      defaultLocale,
      live: own.find((row) => LIVE_STATES.includes(row.state)) ?? null,
      working: own.find((row) => !LIVE_STATES.includes(row.state)) ?? null,
      now,
    });
  });
  return { items: items.sort(byStartDescending) };
}
