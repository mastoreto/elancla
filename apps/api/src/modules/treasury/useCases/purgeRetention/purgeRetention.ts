import {
  AUDIT_ACTIONS,
  type PurgeRetentionBody,
  type PurgeRetentionResultDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { getStorage } from "../../../../core/storage";
import {
  countPendingBefore,
  deleteMediaFileRows,
  deleteMovementRows,
  findLinkedRows,
  findPurgeCandidateRows,
  lockPeriods,
} from "../../data";
import {
  RetentionNotElapsedError,
  retentionCutoff,
  selectPurgeableMovements,
} from "../../domain";
import { toDay } from "../../mappers";
import { loadTreasuryClock } from "../loadTreasuryClock";
import { postCarryForward } from "./postCarryForward";
import { summarizeBalanceImpact } from "./summarizeBalanceImpact";

const MONEY_DECIMALS = 4;

interface StoredFile {
  id: string;
  key: string;
}

/** The private files are erased after the database commit: a rollback must not lose them. */
async function eraseStoredFiles(files: readonly StoredFile[]): Promise<void> {
  const storage = getStorage("private");
  for (const file of files) {
    try {
      await storage.delete(file.key);
    } catch (error) {
      console.error(
        JSON.stringify({
          level: "error",
          job: "treasury.retention.purge",
          mediaFileId: file.id,
          message: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  }
}

/**
 * Erases the entries dated before a day, with their revisions, votes and files (D-69). Nothing
 * newer than the retention period goes; a pending expense stays, and so does any entry tied to one
 * that stays (a counter-entry and what it cancels, the two legs of a transfer go together). The
 * net of what was erased is carried forward as an opening-balance entry per account and fund dated
 * on the cutoff, so balances do not move; the trail keeps what was erased and what was carried.
 * It takes the periods lock exclusive: it cannot run alongside a close or a write.
 */
export async function purgeRetention(
  ctx: AuthenticatedContext,
  { before, reason }: PurgeRetentionBody,
): Promise<PurgeRetentionResultDto> {
  const files: StoredFile[] = [];
  const result = await withTransaction(db, async (tx) => {
    const { organizationId } = ctx;
    await lockPeriods(tx, organizationId, "exclusive");
    const clock = await loadTreasuryClock(tx, organizationId);
    const latestAllowed = retentionCutoff(clock.today, clock.retentionYears);
    if (before > latestAllowed) {
      throw new RetentionNotElapsedError(clock.retentionYears, latestAllowed);
    }

    const candidates = await findPurgeCandidateRows(tx, organizationId, before);
    const linked = await findLinkedRows(tx, organizationId, candidates);
    const purgeableIds = selectPurgeableMovements(candidates, linked);
    const purged = candidates.filter((row) => purgeableIds.has(row.id));
    const pending = await countPendingBefore(tx, organizationId, before);
    const mediaFiles = purged.flatMap((row) =>
      row.attachments.map((attachment) => attachment.mediaFile),
    );

    await deleteMovementRows(tx, organizationId, [...purgeableIds]);
    await deleteMediaFileRows(
      tx,
      mediaFiles.map((file) => file.id),
    );
    files.push(...mediaFiles);
    const balanceImpact = summarizeBalanceImpact(purged);
    const carriedForward = await postCarryForward(tx, ctx, {
      clock,
      before,
      impacts: balanceImpact,
    });

    const outcome: PurgeRetentionResultDto = {
      before,
      deletedMovements: purged.length,
      deletedFiles: mediaFiles.length,
      keptMovements: candidates.length - purged.length + pending,
    };
    await writeAudit(tx, auditSourceFrom(ctx, organizationId), {
      action: AUDIT_ACTIONS.treasuryRetention.purged,
      reason,
      metadata: {
        ...outcome,
        retentionYears: clock.retentionYears,
        latestAllowed,
        balanceImpact,
        carriedForward,
        movements: purged.map((row) => ({
          code: row.code,
          operationDate: toDay(row.operationDate),
          kind: row.kind,
          direction: row.direction,
          status: row.status,
          amount: row.amount.toFixed(MONEY_DECIMALS),
          currency: row.currency,
        })),
      },
    });
    return outcome;
  });
  await eraseStoredFiles(files);
  return result;
}
