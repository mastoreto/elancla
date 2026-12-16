import type { MovementDetailDto } from "@ancla/contracts";
import type { db, Prisma } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import {
  findMovementRow,
  findTransferGroupRows,
  findVoidPairRows,
  listApprovalRows,
  listAttachmentRows,
  listRevisionRows,
  type MovementRow,
} from "../../data";
import { toMovementDetailDto } from "../../mappers";
import type { TreasuryClock } from "../loadTreasuryClock";

interface DetailOptions {
  organizationId: string;
  id: string;
  clock: Pick<TreasuryClock, "today" | "approvalQuorum">;
  /** Reads of a confidential note are audited by the caller before it passes `true`. */
  revealConfidentialNote: boolean;
}

/** The other entries tied to this one: the leg of a transfer, the cancelled entry or its counter-entry. */
async function loadLinkedRows(
  client: Prisma.TransactionClient | typeof db,
  organizationId: string,
  row: MovementRow,
): Promise<MovementRow[]> {
  const linked: MovementRow[] = [];
  if (row.transferGroupId) {
    const group = await findTransferGroupRows(
      client,
      organizationId,
      row.transferGroupId,
    );
    linked.push(...group.filter((entry) => entry.id !== row.id));
  }
  const pairIds = [row.voidsMovementId, row.voidedBy?.id].filter(
    (id): id is string => id !== null && id !== undefined,
  );
  if (pairIds.length > 0) {
    linked.push(...(await findVoidPairRows(client, organizationId, pairIds)));
  }
  return linked;
}

export async function loadMovementDetail(
  client: Prisma.TransactionClient | typeof db,
  options: DetailOptions,
): Promise<MovementDetailDto> {
  const row = await findMovementRow(client, options.organizationId, options.id);
  if (!row) throw new NotFoundError("The movement was not found");
  const [revisions, approvals, attachments, linked] = await Promise.all([
    listRevisionRows(client, row.id),
    listApprovalRows(client, row.id),
    listAttachmentRows(client, row.id),
    loadLinkedRows(client, options.organizationId, row),
  ]);
  return toMovementDetailDto({
    row,
    revisions,
    approvals,
    attachments,
    linked,
    approvalQuorum: options.clock.approvalQuorum,
    today: options.clock.today,
    revealConfidentialNote: options.revealConfidentialNote,
  });
}
