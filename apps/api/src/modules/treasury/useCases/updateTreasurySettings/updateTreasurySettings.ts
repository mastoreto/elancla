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
  hasAnyMovementRow,
  lockPeriods,
  updateSettingsIfVersion,
} from "../../data";
import {
  mapUniqueViolation,
  StaleVersionError,
  StartDateLockedError,
} from "../../domain";
import { toTreasurySettingsDto } from "../../mappers";

/** Version 0 means "never saved": the first save creates the row. */
const UNSAVED_VERSION = 0;

/**
 * Saves the start date, the board quorum and the retention years (D-69). The start date is fixed
 * once the ledger has entries: the opening balances sit on it. The periods lock (exclusive) keeps
 * a write from landing between the check and the save.
 */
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
      await lockPeriods(tx, ctx.organizationId, "exclusive");
      const current = await findSettingsRow(tx, ctx.organizationId);
      const currentStartDate = toTreasurySettingsDto(current).startDate;
      if (
        body.startDate !== currentStartDate &&
        (await hasAnyMovementRow(tx, ctx.organizationId))
      ) {
        throw new StartDateLockedError();
      }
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
