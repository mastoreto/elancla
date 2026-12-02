import type { PublicBlogImageDto } from "@ancla/contracts";
import { NotFoundError } from "../../../../core/errors";
import { getStorageEnv } from "../../../../core/storage";
import { listLiveSnapshots } from "../../../editorial";
import { listEpisodeLinks } from "../../../podcasts";
import {
  findBlogMedia,
  findEpisodeShowIds,
  findOrganizationLocales,
  findPublicPodcastShows,
} from "../../data";
import {
  buildPodcastEpisodeEntries,
  pickPodcastEpisodeTranslation,
  resolvePublicLocale,
} from "../../domain";
import { webpVariantsOf } from "../../mappers";
import type {
  PublicPodcastContext,
  ServedPodcastEpisode,
  ServedPodcastShow,
} from "../../types";

export interface PodcastCorpus {
  /** Shows with at least one published episode, in the order set in the CRM. */
  shows: ServedPodcastShow[];
  ctx: PublicPodcastContext;
}

/** Newest published first; the id (time ordered) keeps the order stable on a tie. */
const byNewestPublished = (
  a: ServedPodcastEpisode,
  b: ServedPodcastEpisode,
): number =>
  b.snapshot.publishedOn.localeCompare(a.snapshot.publishedOn) ||
  b.episodeId.localeCompare(a.episodeId);

/**
 * Everything the public podcasts read, loaded once per request and calculated in memory: the
 * shows, the published episodes with their links, and the cover images.
 * ponytail: in-memory scan, materialize columns if episodes grow past ~1000.
 */
export async function loadPodcastCorpus(input: {
  organizationId: string;
  requestedLocale: string | undefined;
}): Promise<PodcastCorpus> {
  const { organizationId, requestedLocale } = input;
  const organization = await findOrganizationLocales(organizationId);
  if (!organization) throw new NotFoundError("The church was not found");
  const { defaultLocale, locales } = organization;
  const locale = resolvePublicLocale(requestedLocale, locales, defaultLocale);
  const served = { locale, defaultLocale };

  const [live, showByEpisode, showRows] = await Promise.all([
    listLiveSnapshots(organizationId, "PODCAST_EPISODE"),
    findEpisodeShowIds(organizationId),
    findPublicPodcastShows(organizationId),
  ]);
  const links = await listEpisodeLinks(
    organizationId,
    live.map(({ entityId }) => entityId),
  );
  const episodes = buildPodcastEpisodeEntries(live, showByEpisode, links)
    .flatMap((entry): ServedPodcastEpisode[] => {
      const picked = pickPodcastEpisodeTranslation(entry.snapshot, served);
      return picked ? [{ ...entry, ...picked }] : [];
    })
    .sort(byNewestPublished);

  const shows = showRows.flatMap((row): ServedPodcastShow[] => {
    const own = episodes.filter(({ showId }) => showId === row.id);
    const translation = [locale, defaultLocale]
      .map((candidate) => row.translations.find((t) => t.locale === candidate))
      .find((found) => found !== undefined);
    if (own.length === 0 || !translation) return [];
    return [
      {
        row,
        locale: translation.locale,
        translation: {
          name: translation.name,
          slug: translation.slug,
          description: translation.description,
        },
        episodes: own,
      },
    ];
  });

  const coverIds = episodes.flatMap(
    ({ snapshot }) => snapshot.coverMediaId ?? [],
  );
  const publicBaseUrl = getStorageEnv().MEDIA_PUBLIC_BASE_URL;
  const coverRows =
    coverIds.length === 0
      ? []
      : await findBlogMedia(organizationId, [...new Set(coverIds)]);
  const covers = new Map<string, PublicBlogImageDto[]>(
    coverRows.map((row) => [row.id, webpVariantsOf(row, publicBaseUrl)]),
  );
  return { shows, ctx: { ...served, covers, publicBaseUrl } };
}
