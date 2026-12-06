import {
  AUDIT_ACTIONS,
  type SiteDto,
  type SiteKind,
  type UpdateSiteBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { ValidationError } from "../../../../core/errors";
import { ensureSiteRow, updateSiteUrl } from "../../data";
import { toDbSiteKind } from "../../domain";
import { toSiteDto } from "../../mappers";

/** Sets the public URL of a secondary site. The main site's address is edited in its settings. */
export async function updateSite(
  ctx: AuthenticatedContext,
  kind: SiteKind,
  body: UpdateSiteBody,
): Promise<SiteDto> {
  if (kind === "main") {
    throw new ValidationError(
      "The main site's address is edited in the site settings",
    );
  }
  return withTransaction(db, async (tx) => {
    const current = await ensureSiteRow(
      tx,
      ctx.organizationId,
      toDbSiteKind(kind),
    );
    const updated = await updateSiteUrl(tx, current.id, body.url);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.site.updated,
      entity: { type: "site", id: updated.id },
      before: toSiteDto(current),
      after: toSiteDto(updated),
      metadata: { entityLabel: kind },
    });
    return toSiteDto(updated);
  });
}
