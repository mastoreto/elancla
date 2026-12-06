import { db, type SiteKind } from "@ancla/db";
import { sha256Hex } from "../../../core/crypto";
import { withTransaction } from "../../../core/db";
import { parseSiteKey } from "../../../modules/siteKeys";

/** The names the CRM lists these keys under; the site-keys spec never revokes them. */
export const E2E_SITE_KEY_NAMES = {
  MAIN: "e2e-seeded-web",
  CHALLENGE: "e2e-seeded-desafio",
} as const satisfies Record<SiteKind, string>;

const ENV_VARIABLE_OF = {
  MAIN: "SITE_API_KEY",
  CHALLENGE: "CHALLENGE_SITE_API_KEY",
} as const satisfies Record<SiteKind, string>;

/**
 * Makes the key in `SITE_API_KEY` / `CHALLENGE_SITE_API_KEY` (fixed, non-secret values of
 * `.env.test`) valid and active in the test database for its site, so the sites started by
 * Playwright can read the public API. The row is upserted by id and its revocation cleared, so it
 * is idempotent and heals a previous run.
 */
export async function ensureE2eSiteKey(
  organizationId: string,
  kind: SiteKind,
  rawKey: string | undefined,
): Promise<void> {
  const parsed = rawKey ? parseSiteKey(rawKey) : null;
  if (!parsed) {
    throw new Error(
      `${ENV_VARIABLE_OF[kind]} in .env.test is missing or not a valid site key (sk_<uuid>_<secret>).`,
    );
  }
  const secretHash = sha256Hex(parsed.secret);
  const name = E2E_SITE_KEY_NAMES[kind];
  await withTransaction(db, async (tx) => {
    const site = await tx.site.upsert({
      where: { organizationId_kind: { organizationId, kind } },
      create: { organizationId, kind },
      update: {},
    });
    await tx.siteApiKey.upsert({
      where: { id: parsed.id },
      create: {
        id: parsed.id,
        organizationId,
        siteId: site.id,
        name,
        secretHash,
        createdById: null,
      },
      update: { name, siteId: site.id, secretHash, revokedAt: null },
    });
  });
}
