import {
  AUDIT_ACTIONS,
  type FairPlaySettingsDto,
  type UpdateFairPlayBody,
} from "@ancla/contracts";
import { db, Prisma } from "@ancla/db";
import { type AuditSource, writeAudit } from "../../../../core/audit";
import { updateChurchRow } from "../../data";
import { readFairPlayMessages } from "../../domain";
import { resolveAdminScope } from "../resolveAdminScope";

/** Saves the notice of a church: blank texts are dropped so the default text applies. */
export async function updateFairPlaySettings(input: {
  organizationId: string;
  participantId: string;
  churchId: string;
  body: UpdateFairPlayBody;
  source: AuditSource;
}): Promise<FairPlaySettingsDto> {
  await resolveAdminScope({
    organizationId: input.organizationId,
    participantId: input.participantId,
    requestedChurchId: input.churchId,
  });
  const messages = readFairPlayMessages(input.body.messages);
  await applyFairPlay(
    input.churchId,
    input.body.enabled,
    messages,
    input.source,
  );
  return { enabled: input.body.enabled, messages };
}

/** Shared with the CRM, which edits the same fields. */
export async function applyFairPlay(
  churchId: string,
  enabled: boolean,
  messages: Record<string, string>,
  source: AuditSource,
): Promise<void> {
  await updateChurchRow(db, churchId, {
    fairPlayEnabled: enabled,
    fairPlayMessages:
      Object.keys(messages).length > 0 ? messages : Prisma.DbNull,
  });
  await writeAudit(db, source, {
    action: AUDIT_ACTIONS.challengeChurch.fairPlayUpdated,
    entity: { type: "challengeChurch", id: churchId },
    metadata: { enabled },
  });
}
