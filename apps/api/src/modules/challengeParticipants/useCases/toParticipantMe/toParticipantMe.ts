import type { ParticipantMeDto } from "@ancla/contracts";
import type { ParticipantRow } from "../../data";

export function toParticipantMe(row: ParticipantRow): ParticipantMeDto {
  return {
    registered: row.emailVerifiedAt !== null,
    email: row.emailVerifiedAt ? row.email : null,
    displayName: row.displayName,
    locale: row.locale,
    showNameInRanking: row.showNameInRanking,
  };
}
