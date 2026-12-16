import {
  AUDIT_ACTIONS,
  type TreasuryCurrenciesDto,
  type UpdateTreasuryCurrenciesBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { listCurrenciesInUse, updateCurrencies } from "../../data";
import { CurrencyInUseError } from "../../domain";
import { toTreasuryCurrenciesDto } from "../../mappers";
import { requireOrganization } from "../requireOrganization";

/** Enables or disables the currencies of the church; a currency with active accounts stays on. */
export function updateTreasuryCurrencies(
  ctx: AuthenticatedContext,
  body: UpdateTreasuryCurrenciesBody,
): Promise<TreasuryCurrenciesDto> {
  return withTransaction(db, async (tx) => {
    const before = toTreasuryCurrenciesDto(
      await requireOrganization(tx, ctx.organizationId),
    );
    const stillUsed = (
      await listCurrenciesInUse(tx, ctx.organizationId)
    ).filter((code) => !body.enabled.some((enabled) => enabled === code));
    if (stillUsed.length > 0) throw new CurrencyInUseError(stillUsed);

    const after = toTreasuryCurrenciesDto(
      await updateCurrencies(tx, ctx.organizationId, body.enabled),
    );
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.treasuryCurrencies.updated,
      entity: { type: "organization", id: ctx.organizationId },
      before: { enabled: before.enabled },
      after: { enabled: after.enabled },
    });
    return after;
  });
}
