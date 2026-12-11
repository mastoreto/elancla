import type {
  ParticipantMeDto,
  UpdateParticipantPreferencesBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { updateParticipantRow } from "../../data";
import { toParticipantMe } from "../toParticipantMe";

/** Opt-in choices of the participant, such as showing their name in the public ranking. */
export async function updateParticipantPreferences(
  participantId: string,
  body: UpdateParticipantPreferencesBody,
): Promise<ParticipantMeDto> {
  const row = await updateParticipantRow(db, participantId, {
    showNameInRanking: body.showNameInRanking,
  });
  return toParticipantMe(row);
}
