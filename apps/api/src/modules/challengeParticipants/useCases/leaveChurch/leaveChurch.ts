import type { ChurchMeDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { withTransaction } from "../../../../core/db";
import { deleteChurchAdminOutside, setParticipantChurch } from "../../data";
import { getMyChurch } from "../getMyChurch";

/** Leaves the church: the person stops counting in its ranking and stops administering it. */
export async function leaveChurch(input: {
  participantId: string;
  now: Date;
}): Promise<ChurchMeDto> {
  await withTransaction(db, async (tx) => {
    await setParticipantChurch(tx, input.participantId, null, input.now);
    await deleteChurchAdminOutside(tx, input.participantId, null);
  });
  return getMyChurch(input.participantId);
}
