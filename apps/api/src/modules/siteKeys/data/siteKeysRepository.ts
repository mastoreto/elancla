import { db, type Prisma, type SiteKind } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";

const LIST_LIMIT = 100;

const WITH_SITE_KIND = { site: { select: { kind: true } } } as const;

export interface NewSiteKey {
  organizationId: string;
  siteId: string;
  name: string;
  secretHash: string;
  createdById: string | null;
}

/**
 * Active keys first, then the most recently revoked: however many revoked ones pile up, the limit
 * never hides a live key.
 */
export function listSiteKeyRows(organizationId: string) {
  return forOrganization(db, organizationId).siteApiKey.findMany({
    include: WITH_SITE_KIND,
    orderBy: [{ revokedAt: { sort: "desc", nulls: "first" } }, { id: "desc" }],
    take: LIST_LIMIT,
  });
}

/**
 * The site of that kind, created on first use: the migration creates one per kind for the existing
 * churches, and this covers any church created afterwards.
 */
export function ensureSiteRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  kind: SiteKind,
) {
  return tx.site.upsert({
    where: { organizationId_kind: { organizationId, kind } },
    create: { organizationId, kind },
    update: {},
  });
}

/**
 * Serializes the transactions that create keys for one site: the second waits here until the
 * first commits, so the count of active keys it reads afterwards is current.
 */
export async function lockSiteKeys(
  tx: Prisma.TransactionClient,
  siteId: string,
): Promise<void> {
  await tx.$queryRaw`SELECT "id" FROM "sites" WHERE "id" = ${siteId}::uuid FOR UPDATE`;
}

export function countActiveSiteKeyRows(
  tx: Prisma.TransactionClient,
  siteId: string,
): Promise<number> {
  return tx.siteApiKey.count({ where: { siteId, revokedAt: null } });
}

export function createSiteKeyRow(
  tx: Prisma.TransactionClient,
  input: NewSiteKey,
) {
  return tx.siteApiKey.create({ data: input, include: WITH_SITE_KIND });
}

/** The key if it belongs to the organization and is still active. */
export function findActiveSiteKeyRowIn(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
) {
  return tx.siteApiKey.findFirst({
    where: { id, organizationId, revokedAt: null },
    include: WITH_SITE_KIND,
  });
}

export function markSiteKeyRevoked(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
) {
  return tx.siteApiKey.update({
    where: { id, organizationId },
    data: { revokedAt: new Date() },
    include: WITH_SITE_KIND,
  });
}

export function listSiteRows(organizationId: string) {
  return forOrganization(db, organizationId).site.findMany({
    orderBy: { kind: "asc" },
  });
}

export function updateSiteUrl(
  tx: Prisma.TransactionClient,
  siteId: string,
  url: string | null,
) {
  return tx.site.update({ where: { id: siteId }, data: { url } });
}
