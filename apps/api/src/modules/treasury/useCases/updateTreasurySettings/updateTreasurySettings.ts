import {
  AUDIT_ACTIONS,
  type TreasurySettingsDto,
  type UpdateTreasurySettingsBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import {
  createSettingsRow,
  findSettingsRow,
  updateSettingsIfVersion,
} from "../../data";
import { mapUniqueViolation, StaleVersionError } from "../../domain";
import { toTreasurySettingsDto } from "../../mappers";

/** Version 0 means "never saved": the first save creates the row. */
const UNSAVED_VERSION = 0;

/** Saves the start date, the board quorum and the retention years (D-69). */
export function updateTreasurySettings(
  ctx: AuthenticatedContext,
  { version, ...body }: UpdateTreasurySettingsBody,
): Promise<TreasurySettingsDto> {
  const values = {
    ...body,
    startDate: new Date(`${body.startDate}T00:00:00.000Z`),
  };
  return mapUniqueViolation(
    withTransaction(db, async (tx) => {
      const current = await findSettingsRow(tx, ctx.organizationId);
      if (!current) {
        if (version !== UNSAVED_VERSION) throw new StaleVersionError();
        await createSettingsRow(tx, ctx.organizationId, values);
      } else {
        const applied = await updateSettingsIfVersion(
          tx,
          { organizationId: ctx.organizationId, version },
          values,
        );
        if (!applied) throw new StaleVersionError();
      }
      const after = toTreasurySettingsDto(
        await findSettingsRow(tx, ctx.organizationId),
      );
      await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
        action: AUDIT_ACTIONS.treasurySettings.updated,
        entity: { type: "treasurySettings", id: ctx.organizationId },
        before: toTreasurySettingsDto(current),
        after,
      });
      return after;
    }),
    () => new StaleVersionError(),
  );
}
