import type { PublicPodcastShowDto } from "@ancla/contracts";
import { NotFoundError } from "../../../../core/errors";
import { toPublicPodcastShowDto } from "../../mappers";
import { loadPodcastCorpus } from "../loadPodcastCorpus";

/**
 * A show with its published episodes, by the slug it has in any of its languages, served in the
 * requested one (or the default). A show with no published episode and an unknown slug are the
 * same 404.
 */
export async function getPublicPodcastShow(input: {
  organizationId: string;
  slug: string;
  requestedLocale: string | undefined;
}): Promise<PublicPodcastShowDto> {
  const { organizationId, slug, requestedLocale } = input;
  const { shows, ctx } = await loadPodcastCorpus({
    organizationId,
    requestedLocale,
  });
  // The slug may belong to another language than the one served (a link in any language works).
  const found = shows.find(({ row }) =>
    row.translations.some((translation) => translation.slug === slug),
  );
  if (!found) throw new NotFoundError("The show was not found");
  return toPublicPodcastShowDto(found, ctx);
}
