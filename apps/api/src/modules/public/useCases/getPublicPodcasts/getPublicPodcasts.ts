import type { PublicPodcastIndexDto } from "@ancla/contracts";
import { toPublicPodcastIndexDto } from "../../mappers";
import { loadPodcastCorpus } from "../loadPodcastCorpus";

/**
 * The podcasts home: the shows that have at least one published episode, in the order set in the
 * CRM. Shows without published episodes, and drafts, are absent.
 */
export async function getPublicPodcasts(input: {
  organizationId: string;
  requestedLocale: string | undefined;
}): Promise<PublicPodcastIndexDto> {
  const { shows, ctx } = await loadPodcastCorpus(input);
  return toPublicPodcastIndexDto(shows, ctx);
}
