import type { db, Prisma } from "@ancla/db";
import {
  type ChurchRow,
  ensureHostChurch,
  findActiveChurchByCode,
  HOST_CHURCH_CODE,
} from "../../data";
import { ChurchNotFoundError, generateChurchCode } from "../../domain";

/**
 * The active church behind a code. The host's code works even in a church that never had its
 * host created (it is made on the spot), so "ANCLA7" always leads to El Ancla.
 */
export async function findChurchByCode(
  client: Prisma.TransactionClient | typeof db,
  organizationId: string,
  code: string,
): Promise<ChurchRow> {
  const found = await findActiveChurchByCode(client, organizationId, code);
  if (found) return found;
  if (code === HOST_CHURCH_CODE) {
    const host = await ensureHostChurch(
      client,
      organizationId,
      generateChurchCode,
    );
    if (host.status === "ACTIVE") return host;
  }
  throw new ChurchNotFoundError();
}
