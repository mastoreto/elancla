import type { SiteKind } from "@ancla/db";
import type { MiddlewareHandler } from "hono";
import { declareAccess } from "../../../../core/authz";
import type { AppEnv } from "../../../../core/context";
import { safeEqualHex, sha256Hex } from "../../../../core/crypto";
import { UnauthenticatedError } from "../../../../core/errors";
import { parseSiteKey } from "../../../siteKeys";
import { findSiteKeyForAuthentication } from "../../data";

const BEARER_PREFIX = "Bearer ";

function bearerTokenOf(header: string | undefined): string {
  if (!header?.startsWith(BEARER_PREFIX)) return "";
  return header.slice(BEARER_PREFIX.length);
}

/**
 * 401 unless the request carries `Authorization: Bearer sk_<keyId>_<secret>` of an active key that
 * belongs to the church named in the path **and** to a site of the given kind (D-60). Every failure
 * throws the same error, so the response never tells a missing key from a revoked one, from
 * another church's or from another site's.
 * It is the access declaration of the public routes: they have no session on purpose.
 */
// ponytail: no rate limit here. `rateLimit` is keyed by IP and the caller is the web server, so it
// would throttle the whole site; phase 1.11 puts a per-route firewall rule, or a limit per key id.
function requireSiteKey(kind: SiteKind): MiddlewareHandler<AppEnv> {
  return declareAccess(async (c, next) => {
    const parsed = parseSiteKey(bearerTokenOf(c.req.header("authorization")));
    if (!parsed) throw new UnauthenticatedError();
    const key = await findSiteKeyForAuthentication(parsed.id);
    // The digest is compared even when the key is unusable, so every failure costs the same.
    const secretMatches = safeEqualHex(
      sha256Hex(parsed.secret),
      key?.secretHash ?? "",
    );
    const usable =
      key !== null &&
      secretMatches &&
      key.revokedAt === null &&
      key.site.kind === kind &&
      key.organization.slug === c.req.param("churchSlug");
    if (!usable) throw new UnauthenticatedError();
    c.get("ctx").organizationId = key.organizationId;
    await next();
  });
}

/** The routes of the church's main web. */
export const requireMainSiteKey = requireSiteKey("MAIN");

/** The routes of the summer challenge site (D-61). */
export const requireChallengeSiteKey = requireSiteKey("CHALLENGE");
