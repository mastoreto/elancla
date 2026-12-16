import type { FairPlaySettingsDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import { findChurchById } from "../../data";
import { readFairPlayMessages } from "../../domain";
import { resolveAdminScope } from "../resolveAdminScope";

/** The fair-play notice settings of a church the caller administers. */
export async function getFairPlaySettings(input: {
  organizationId: string;
  participantId: string;
  churchId: string;
}): Promise<FairPlaySettingsDto> {
  await resolveAdminScope({ ...input, requestedChurchId: input.churchId });
  const church = await findChurchById(db, input.organizationId, input.churchId);
  if (!church) throw new NotFoundError("The church was not found");
  return {
    enabled: church.fairPlayEnabled,
    messages: readFairPlayMessages(church.fairPlayMessages),
  };
}
