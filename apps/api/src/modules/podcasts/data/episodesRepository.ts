import { db, type Prisma } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";

type Client = Prisma.TransactionClient | typeof db;

export interface EpisodeRow {
  id: string;
  showId: string;
}

/** Newest created first (a v7 uuid is time ordered). */
export function listEpisodeRows(organizationId: string): Promise<EpisodeRow[]> {
  return forOrganization(db, organizationId).podcastEpisode.findMany({
    select: { id: true, showId: true },
    orderBy: { id: "desc" },
  });
}

export function findEpisodeRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<EpisodeRow | null> {
  return client.podcastEpisode.findFirst({
    where: { id, organizationId },
    select: { id: true, showId: true },
  });
}

/** An episode with no content yet: its content goes through the editorial workflow. */
export function createEpisodeRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  showId: string,
): Promise<{ id: string }> {
  return tx.podcastEpisode.create({
    data: { organizationId, showId },
    select: { id: true },
  });
}

export async function deleteEpisodeRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<void> {
  await tx.podcastEpisode.deleteMany({ where: { id, organizationId } });
}

/** Names of the shows of the CRM list, with every language (a deleted show keeps its episodes' rows only if it had none). */
export function findShowNames(
  organizationId: string,
  ids: readonly string[],
): Promise<{ id: string; translations: { locale: string; name: string }[] }[]> {
  return forOrganization(db, organizationId).podcastShow.findMany({
    where: { id: { in: [...ids] } },
    select: {
      id: true,
      translations: { select: { locale: true, name: true } },
    },
  });
}
