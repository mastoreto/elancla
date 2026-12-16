import type { ChurchMeDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { findAdminOf, findChurchOfParticipant } from "../../data";

/** The participant's church (with the code to share) and what they may administer. */
export async function getMyChurch(participantId: string): Promise<ChurchMeDto> {
  const [church, admin] = await Promise.all([
    findChurchOfParticipant(db, participantId),
    findAdminOf(db, participantId),
  ]);
  return {
    church: church
      ? {
          id: church.id,
          name: church.name,
          city: church.city,
          country: church.country,
          code: church.code,
          isHost: church.isHost,
        }
      : null,
    adminRole: admin
      ? admin.role === "CHALLENGE"
        ? "challenge"
        : "church"
      : null,
  };
}
