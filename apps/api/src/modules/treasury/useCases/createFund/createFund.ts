import {
  AUDIT_ACTIONS,
  type CreateFundBody,
  type FundDto,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import {
  createFundRow,
  findGeneralFundRow,
  findMinistryFundRow,
  findMinistryName,
} from "../../data";
import {
  FundAlreadyExistsError,
  InvalidTreasuryReferenceError,
  mapUniqueViolation,
} from "../../domain";
import { toFundDto } from "../../mappers";

const GENERAL_FUND_NAME = "Fondo general";

async function createGeneralFund(
  tx: Prisma.TransactionClient,
  organizationId: string,
) {
  if (await findGeneralFundRow(tx, organizationId))
    throw new FundAlreadyExistsError();
  return createFundRow(tx, {
    organizationId,
    kind: "GENERAL",
    name: GENERAL_FUND_NAME,
  });
}

async function createMinistryFundFor(
  tx: Prisma.TransactionClient,
  organizationId: string,
  ministryId: string,
) {
  const ministryName = await findMinistryName(tx, organizationId, ministryId);
  if (ministryName === null) {
    throw new InvalidTreasuryReferenceError(
      "invalid_ministry",
      "The ministry was not found",
    );
  }
  if (await findMinistryFundRow(tx, organizationId, ministryId)) {
    throw new FundAlreadyExistsError();
  }
  return createFundRow(tx, {
    organizationId,
    kind: "MINISTRY",
    name: ministryName,
    ministryId,
  });
}

/**
 * Funds are created by the system (the general one and one per ministry, D-49); this repairs one
 * that is missing. Project funds come with phase 2.5, so there is no manual way to make one.
 */
export function createFund(
  ctx: AuthenticatedContext,
  body: CreateFundBody,
): Promise<FundDto> {
  return mapUniqueViolation(
    withTransaction(db, async (tx) => {
      const row =
        body.kind === "general"
          ? await createGeneralFund(tx, ctx.organizationId)
          : await createMinistryFundFor(
              tx,
              ctx.organizationId,
              body.ministryId,
            );
      await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
        action: AUDIT_ACTIONS.fund.created,
        entity: { type: "fund", id: row.id },
        after: toFundDto(row),
      });
      return toFundDto(row);
    }),
    () => new FundAlreadyExistsError(),
  );
}
