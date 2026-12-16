import {
  AUDIT_ACTIONS,
  type OpenQuestionsSettingsBody,
  type OpenQuestionsSettingsDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { type AuditSource, writeAudit } from "../../../../core/audit";
import { withTransaction } from "../../../../core/db";
import { findOpenQuestionsEnabled, saveOpenQuestionsEnabled } from "../../data";

export async function getOpenQuestionsSettings(
  organizationId: string,
): Promise<OpenQuestionsSettingsDto> {
  return { enabled: await findOpenQuestionsEnabled(organizationId) };
}

/** Turns the serving of open questions on or off; the next quiz that starts already follows it. */
export async function updateOpenQuestionsSettings(
  source: AuditSource,
  organizationId: string,
  body: OpenQuestionsSettingsBody,
): Promise<OpenQuestionsSettingsDto> {
  await withTransaction(db, async (tx) => {
    const before = await findOpenQuestionsEnabled(organizationId);
    await saveOpenQuestionsEnabled(tx, organizationId, body.enabled);
    await writeAudit(tx, source, {
      action: AUDIT_ACTIONS.challengeOpenQuestion.settingsUpdated,
      entity: { type: "challengeSettings", id: organizationId },
      before: { enabled: before },
      after: { enabled: body.enabled },
    });
  });
  return { enabled: body.enabled };
}
