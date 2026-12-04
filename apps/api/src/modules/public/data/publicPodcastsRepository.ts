import { db } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";

/** The shows that are not deleted, in the order set in the CRM, with what the public DTOs need. */
export function findPublicPodcastShows(organizationId: string) {
  return forOrganization(db, organizationId).podcastShow.findMany({
    where: { deletedAt: null },
    include: {
      translations: true,
      coverMedia: true,
      hosts: { include: { personProfile: { select: { name: true } } } },
    },
    orderBy: [{ order: "asc" }, { id: "asc" }],
  });
}

export type PublicPodcastShowRow = Awaited<
  ReturnType<typeof findPublicPodcastShows>
>[number];

/** Which show each episode belongs to, by episode id. */
export async function findEpisodeShowIds(
  organizationId: string,
): Promise<Map<string, string>> {
  const rows = await forOrganization(
    db,
    organizationId,
  ).podcastEpisode.findMany({ select: { id: true, showId: true } });
  return new Map(rows.map((row) => [row.id, row.showId]));
}
