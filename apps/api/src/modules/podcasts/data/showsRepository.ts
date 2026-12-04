import type { UpsertPodcastShowBody } from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";

type Client = Prisma.TransactionClient | typeof db;

const showInclude = {
  translations: true,
  coverMedia: true,
  hosts: { include: { personProfile: { select: { id: true, name: true } } } },
  _count: { select: { episodes: true } },
} satisfies Prisma.PodcastShowInclude;

export type ShowRow = Prisma.PodcastShowGetPayload<{
  include: typeof showInclude;
}>;

/** Shows that are not deleted, in the order the editors set (then oldest first: a v7 id is time ordered). */
export function listShowRows(organizationId: string): Promise<ShowRow[]> {
  return forOrganization(db, organizationId).podcastShow.findMany({
    where: { deletedAt: null },
    include: showInclude,
    orderBy: [{ order: "asc" }, { id: "asc" }],
  });
}

export function findShowRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<ShowRow | null> {
  return client.podcastShow.findFirst({
    where: { id, organizationId, deletedAt: null },
    include: showInclude,
  });
}

/** A show that is not deleted, or `null`. */
export function findShowId(
  client: Client,
  organizationId: string,
  id: string,
): Promise<{ id: string } | null> {
  return client.podcastShow.findFirst({
    where: { id, organizationId, deletedAt: null },
    select: { id: true },
  });
}

/** Of these person profiles, the ones of the organization that hold the `PODCAST_HOST` role. */
export async function findHostIds(
  tx: Prisma.TransactionClient,
  organizationId: string,
  ids: readonly string[],
): Promise<Set<string>> {
  const rows = await tx.personProfile.findMany({
    where: {
      id: { in: [...ids] },
      organizationId,
      roles: { some: { context: "PODCAST_HOST" } },
    },
    select: { id: true },
  });
  return new Set(rows.map((row) => row.id));
}

const translationRows = (translations: UpsertPodcastShowBody["translations"]) =>
  Object.entries(translations).map(([locale, { name, slug, description }]) => ({
    locale,
    name,
    slug,
    description: description || null,
  }));

export function createShowRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  body: UpsertPodcastShowBody,
): Promise<ShowRow> {
  return tx.podcastShow.create({
    data: {
      organizationId,
      coverMediaId: body.coverMediaId,
      order: body.order,
      translations: { create: translationRows(body.translations) },
      hosts: {
        create: body.hostIds.map((personProfileId) => ({ personProfileId })),
      },
    },
    include: showInclude,
  });
}

/** Replaces the fields, the translations and the hosts only if the `version` still matches (the optimistic lock). */
export async function replaceShowIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  body: UpsertPodcastShowBody,
): Promise<boolean> {
  const { count } = await tx.podcastShow.updateMany({
    where: { ...where, deletedAt: null },
    data: {
      coverMediaId: body.coverMediaId,
      order: body.order,
      version: { increment: 1 },
    },
  });
  if (count === 0) return false;
  await tx.podcastShowTranslation.deleteMany({ where: { showId: where.id } });
  await tx.podcastShowTranslation.createMany({
    data: translationRows(body.translations).map((row) => ({
      ...row,
      showId: where.id,
    })),
  });
  await tx.podcastShowHost.deleteMany({ where: { showId: where.id } });
  await tx.podcastShowHost.createMany({
    data: body.hostIds.map((personProfileId) => ({
      showId: where.id,
      personProfileId,
    })),
  });
  return true;
}

export async function softDeleteShow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<void> {
  await tx.podcastShow.updateMany({
    where: { id, organizationId, deletedAt: null },
    data: { deletedAt: new Date(), version: { increment: 1 } },
  });
}

/** Every episode counts, drafts included: it is what blocks the delete. */
export function countShowEpisodes(
  tx: Prisma.TransactionClient,
  organizationId: string,
  showId: string,
): Promise<number> {
  return tx.podcastEpisode.count({ where: { organizationId, showId } });
}

export function findTakenShowSlug(
  tx: Prisma.TransactionClient,
  input: {
    organizationId: string;
    slugs: readonly { locale: string; slug: string }[];
    exceptId?: string;
  },
): Promise<{ locale: string; slug: string } | null> {
  return tx.podcastShowTranslation.findFirst({
    where: {
      OR: input.slugs.map(({ locale, slug }) => ({ locale, slug })),
      show: {
        organizationId: input.organizationId,
        deletedAt: null,
        ...(input.exceptId ? { id: { not: input.exceptId } } : {}),
      },
    },
    select: { locale: true, slug: true },
  });
}
