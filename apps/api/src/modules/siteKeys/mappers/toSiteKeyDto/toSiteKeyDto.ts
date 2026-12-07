import type { SiteDto, SiteKeyDto } from "@ancla/contracts";
import type { Site, SiteApiKey, SiteKind } from "@ancla/db";
import { fromDbSiteKind, siteKeyHint } from "../../domain";

type SiteKeyWithSite = SiteApiKey & { site: { kind: SiteKind } };

/** Explicit field list: the secret hash never leaves the API. */
export function toSiteKeyDto(key: SiteKeyWithSite): SiteKeyDto {
  return {
    id: key.id,
    name: key.name,
    site: fromDbSiteKind(key.site.kind),
    hint: siteKeyHint(key.id),
    createdAt: key.createdAt.toISOString(),
    revokedAt: key.revokedAt?.toISOString() ?? null,
  };
}

/** The main site's address lives in its settings, so its row never carries one. */
export function toSiteDto(site: Pick<Site, "kind" | "url">): SiteDto {
  return {
    kind: fromDbSiteKind(site.kind),
    url: site.kind === "MAIN" ? null : site.url,
  };
}
