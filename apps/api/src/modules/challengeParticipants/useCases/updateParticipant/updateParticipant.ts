import type { ParticipantMeDto, UpdateParticipantBody } from "@ancla/contracts";
import { db } from "@ancla/db";
import { updateParticipantRow } from "../../data";
import { toParticipantMe } from "../toParticipantMe";

export async function updateParticipant(
  participantId: string,
  body: UpdateParticipantBody,
): Promise<ParticipantMeDto> {
  const row = await updateParticipantRow(db, participantId, body);
  return toParticipantMe(row);
}
