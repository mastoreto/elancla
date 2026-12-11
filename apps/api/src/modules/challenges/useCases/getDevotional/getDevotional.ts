import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import { findDevotionalRow } from "../../data";
import { listDevotionals } from "../listDevotionals";

/**
 * One devotional as its row of the list: its edition, kind, release moment and revisions. The
 * editor needs it to know the edition it belongs to.
 */
export async function getDevotional(
  organizationId: string,
  id: string,
): Promise<ChallengeDevotionalListItemDto> {
  const row = await findDevotionalRow(db, organizationId, id);
  const { items } = row
    ? await listDevotionals(organizationId, row.editionId)
    : { items: [] };
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new NotFoundError("The devotional was not found");
  return item;
}
