import type { ChurchMeDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { withTransaction } from "../../../../core/db";
import { findShownEditionRow } from "../../../challenges";
import {
  deleteChurchAdminOutside,
  type ParticipantRow,
  setParticipantChurch,
} from "../../data";
import { ChurchChangeClosedError } from "../../domain";
import { findChurchByCode } from "../findChurchByCode";
import { getMyChurch } from "../getMyChurch";

const MS_PER_DAY = 86_400_000;
const CHANGE_WINDOW_DAYS = 7;

/**
 * Joins the church of a code (no account needed). Changing from one church to another is only
 * possible during the first week of the edition; the points go with the person. A church
 * administrator who changes church stops administering the old one.
 */
export async function joinChurch(input: {
  organizationId: string;
  participant: ParticipantRow;
  code: string;
  now: Date;
}): Promise<ChurchMeDto> {
  const { organizationId, participant, now } = input;
  const target = await findChurchByCode(db, organizationId, input.code);
  if (participant.churchId === target.id) return getMyChurch(participant.id);
  if (participant.churchId) await assertChangeOpen(organizationId, now);
  await withTransaction(db, async (tx) => {
    await setParticipantChurch(tx, participant.id, target.id, now);
    await deleteChurchAdminOutside(tx, participant.id, target.id);
  });
  return getMyChurch(participant.id);
}

async function assertChangeOpen(
  organizationId: string,
  now: Date,
): Promise<void> {
  const shown = await findShownEditionRow(db, organizationId);
  if (!shown) return;
  const closesAt =
    shown.edition.startsOn.getTime() + CHANGE_WINDOW_DAYS * MS_PER_DAY;
  if (now.getTime() >= closesAt) throw new ChurchChangeClosedError();
}
