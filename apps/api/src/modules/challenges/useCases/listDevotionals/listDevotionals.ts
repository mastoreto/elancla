import type {
  ChallengeDevotionalListDto,
  ChallengeDevotionalListItemDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { listCurrentRevisionRows, type RevisionRow } from "../../../editorial";
import { findOrganizationSermonConfig } from "../../../sermons";
import { listDevotionalRows } from "../../data";
import { toChallengeDevotionalListItemDto } from "../../mappers";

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

/** By day; a devotional without a day yet goes last. */
const byDay = (
  a: ChallengeDevotionalListItemDto,
  b: ChallengeDevotionalListItemDto,
): number =>
  (a.day ?? Number.MAX_SAFE_INTEGER) - (b.day ?? Number.MAX_SAFE_INTEGER);

/** The devotionals of an edition with their live and working revision, in a fixed number of queries. */
export async function listDevotionals(
  organizationId: string,
  editionId: string,
): Promise<ChallengeDevotionalListDto> {
  const config = await findOrganizationSermonConfig(db, organizationId);
  const defaultLocale = config?.defaultLocale ?? "";
  const [rows, revisions] = await Promise.all([
    listDevotionalRows(organizationId, editionId),
    listCurrentRevisionRows(organizationId, "CHALLENGE_DEVOTIONAL"),
  ]);
  const byEntity = groupByEntity(revisions);
  const items = rows.map((row) => {
    const own = byEntity.get(row.id) ?? [];
    return toChallengeDevotionalListItemDto({
      ...row,
      defaultLocale,
      live:
        own.find((revision) => LIVE_STATES.includes(revision.state)) ?? null,
      working:
        own.find((revision) => !LIVE_STATES.includes(revision.state)) ?? null,
    });
  });
  return { items: items.sort(byDay) };
}
