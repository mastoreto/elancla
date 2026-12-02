import { db, type Platform, type Prisma } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";
import type { PlatformLinkFields } from "../../sermons";

type Client = Prisma.TransactionClient | typeof db;

export type EpisodeLinkRow = Prisma.PlatformLinkGetPayload<object>;

/** Every platform link (YouTube and manual) of these episodes, by episode id. */
export async function listEpisodeLinks(
  organizationId: string,
  episodeIds: readonly string[],
): Promise<Map<string, EpisodeLinkRow[]>> {
  const rows = await forOrganization(db, organizationId).platformLink.findMany({
    where: { entityType: "PODCAST_EPISODE", entityId: { in: [...episodeIds] } },
    orderBy: { id: "asc" },
  });
  const byEpisode = new Map<string, EpisodeLinkRow[]>();
  for (const row of rows) {
    byEpisode.set(row.entityId, [...(byEpisode.get(row.entityId) ?? []), row]);
  }
  return byEpisode;
}

export interface NewEpisodeYoutubeLink extends PlatformLinkFields {
  organizationId: string;
  episodeId: string;
  externalId: string;
  url: string;
}

export function createEpisodeYoutubeLinkRow(
  tx: Prisma.TransactionClient,
  { episodeId, ...data }: NewEpisodeYoutubeLink,
): Promise<EpisodeLinkRow> {
  return tx.platformLink.create({
    data: {
      ...data,
      entityType: "PODCAST_EPISODE",
      entityId: episodeId,
      platform: "YOUTUBE",
    },
  });
}

export interface NewManualLink {
  platform: Extract<Platform, "SPOTIFY" | "APPLE_PODCASTS">;
  externalId: string;
  url: string;
}

/** Replaces the manual (non YouTube) links of the episode with these; the YouTube link stays. */
export async function replaceManualLinks(
  tx: Prisma.TransactionClient,
  organizationId: string,
  episodeId: string,
  links: readonly NewManualLink[],
): Promise<void> {
  await tx.platformLink.deleteMany({
    where: {
      organizationId,
      entityType: "PODCAST_EPISODE",
      entityId: episodeId,
      platform: { in: ["SPOTIFY", "APPLE_PODCASTS"] },
    },
  });
  if (links.length === 0) return;
  await tx.platformLink.createMany({
    data: links.map((link) => ({
      ...link,
      organizationId,
      entityType: "PODCAST_EPISODE" as const,
      entityId: episodeId,
    })),
  });
}

/** An episode's links go with it, which frees the YouTube video to be linked again. */
export async function deleteEpisodeLinks(
  tx: Prisma.TransactionClient,
  organizationId: string,
  episodeId: string,
): Promise<void> {
  await tx.platformLink.deleteMany({
    where: {
      organizationId,
      entityType: "PODCAST_EPISODE",
      entityId: episodeId,
    },
  });
}

/** The links of an episode as `listEpisodeLinks` gives them, read inside a transaction. */
export function findEpisodeLinks(
  client: Client,
  organizationId: string,
  episodeId: string,
): Promise<EpisodeLinkRow[]> {
  return client.platformLink.findMany({
    where: {
      organizationId,
      entityType: "PODCAST_EPISODE",
      entityId: episodeId,
    },
    orderBy: { id: "asc" },
  });
}
