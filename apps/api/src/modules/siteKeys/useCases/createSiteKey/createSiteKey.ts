import {
  AUDIT_ACTIONS,
  type CreatedSiteKeyDto,
  type CreateSiteKeyBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { type AuditSource, writeAudit } from "../../../../core/audit";
import { sha256Hex } from "../../../../core/crypto";
import { withTransaction } from "../../../../core/db";
import {
  countActiveSiteKeyRows,
  createSiteKeyRow,
  ensureSiteRow,
  lockSiteKeys,
} from "../../data";
import {
  formatSiteKey,
  generateSiteKeySecret,
  hasReachedSiteKeyLimit,
  SiteKeyLimitError,
  toDbSiteKind,
} from "../../domain";
import { toSiteKeyDto } from "../../mappers";

export interface CreateSiteKeyInput {
  organizationId: string;
  body: CreateSiteKeyBody;
  /** The user creating the key; `null` when a script does. */
  createdById: string | null;
  audit: AuditSource;
}

/**
 * Creates a key and returns it with its plain text: the only moment the secret exists on the
 * server (only its SHA-256 is stored). The limit is per site (D-60); the count and the insert share
 * one transaction.
 */
export async function createSiteKey(
  input: CreateSiteKeyInput,
): Promise<CreatedSiteKeyDto> {
  const secret = generateSiteKeySecret();
  const created = await withTransaction(db, async (tx) => {
    const site = await ensureSiteRow(
      tx,
      input.organizationId,
      toDbSiteKind(input.body.site),
    );
    await lockSiteKeys(tx, site.id);
    if (hasReachedSiteKeyLimit(await countActiveSiteKeyRows(tx, site.id))) {
      throw new SiteKeyLimitError();
    }
    const row = await createSiteKeyRow(tx, {
      organizationId: input.organizationId,
      siteId: site.id,
      name: input.body.name,
      secretHash: sha256Hex(secret),
      createdById: input.createdById,
    });
    await writeAudit(tx, input.audit, {
      action: AUDIT_ACTIONS.siteApiKey.created,
      entity: { type: "siteApiKey", id: row.id },
      after: toSiteKeyDto(row),
      metadata: { entityLabel: row.name, site: input.body.site },
    });
    return row;
  });
  return { ...toSiteKeyDto(created), key: formatSiteKey(created.id, secret) };
}
