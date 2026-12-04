import type { GoLiveContext } from "../../editorialTypes";
import { InvalidPodcastReferenceError } from "../errors";

/** The show of the episode is a show of the organization that is not deleted (400 `invalid_show`). */
export async function assertPodcastEpisodeShowValid({
  tx,
  organizationId,
  entityId,
}: GoLiveContext): Promise<void> {
  const show = await tx.podcastShow.findFirst({
    where: {
      organizationId,
      deletedAt: null,
      episodes: { some: { id: entityId, organizationId } },
    },
    select: { id: true },
  });
  if (!show) throw new InvalidPodcastReferenceError();
}
