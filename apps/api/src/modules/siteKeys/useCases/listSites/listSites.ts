import { SITE_KINDS, type SiteDto } from "@ancla/contracts";
import { listSiteRows } from "../../data";
import { fromDbSiteKind, toDbSiteKind } from "../../domain";
import { toSiteDto } from "../../mappers";

/** Every kind of site, in contract order; a kind without a row yet shows without a URL. */
export async function listSites(organizationId: string): Promise<SiteDto[]> {
  const rows = await listSiteRows(organizationId);
  const byKind = new Map(rows.map((row) => [fromDbSiteKind(row.kind), row]));
  return SITE_KINDS.map((kind) =>
    toSiteDto(byKind.get(kind) ?? { kind: toDbSiteKind(kind), url: null }),
  );
}
