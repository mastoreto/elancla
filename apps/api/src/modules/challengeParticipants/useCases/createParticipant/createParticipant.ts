import type {
  CreateParticipantBody,
  ParticipantSessionDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { withTransaction } from "../../../../core/db";
import { createParticipantRow } from "../../data";
import { issueParticipantToken } from "../../domain";
import { toParticipantMe } from "../toParticipantMe";

/**
 * A new anonymous participant and the token of this device (D-62). Not audited: it records nothing
 * about a person, and the trail would fill with every visitor.
 */
export async function createParticipant(
  organizationId: string,
  body: CreateParticipantBody,
): Promise<ParticipantSessionDto> {
  const { token, hash } = issueParticipantToken();
  const row = await withTransaction(db, (tx) =>
    createParticipantRow(tx, { organizationId, ...body, tokenHash: hash }),
  );
  return { token, participant: toParticipantMe(row) };
}
