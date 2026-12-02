import type { PodcastEpisodeListDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { listCurrentRevisionRows, type RevisionRow } from "../../../editorial";
import { findOrganizationSermonConfig } from "../../../sermons";
import { findShowNames, listEpisodeLinks, listEpisodeRows } from "../../data";
import { toPodcastEpisodeListItemDto } from "../../mappers";

const LIVE_STATES = ["PUBLISHED", "PAUSED"];

function nameInLocale(
  translations: { locale: string; name: string }[],
  locale: string,
): string {
  return (
    (translations.find((entry) => entry.locale === locale) ?? translations[0])
      ?.name ?? ""
  );
}

function groupByEntity(revisions: RevisionRow[]): Map<string, RevisionRow[]> {
  const byEntity = new Map<string, RevisionRow[]>();
  for (const revision of revisions) {
    byEntity.set(revision.entityId, [
      ...(byEntity.get(revision.entityId) ?? []),
      revision,
    ]);
  }
  return byEntity;
}

/** Latest published first; an episode with no content yet goes last, newest created first among them. */
const byPublishedOnDescending = (
  a: { publishedOn: string | null },
  b: { publishedOn: string | null },
): number => (b.publishedOn ?? "").localeCompare(a.publishedOn ?? "");

/**
 * Every episode with its live and working revision, its show and every platform link (YouTube
 * views included), in a fixed number of queries whatever the count.
 */
export async function listPodcastEpisodes(
  organizationId: string,
): Promise<PodcastEpisodeListDto> {
  const config = await findOrganizationSermonConfig(db, organizationId);
  const defaultLocale = config?.defaultLocale ?? "";
  const [episodes, revisions] = await Promise.all([
    listEpisodeRows(organizationId),
    listCurrentRevisionRows(organizationId, "PODCAST_EPISODE"),
  ]);
  const [shows, links] = await Promise.all([
    findShowNames(organizationId, [
      ...new Set(episodes.map(({ showId }) => showId)),
    ]),
    listEpisodeLinks(
      organizationId,
      episodes.map(({ id }) => id),
    ),
  ]);
  const showNames = new Map(
    shows.map(({ id, translations }) => [
      id,
      nameInLocale(translations, defaultLocale),
    ]),
  );
  const byEntity = groupByEntity(revisions);

  const items = episodes.map(({ id, showId }) => {
    const own = byEntity.get(id) ?? [];
    return toPodcastEpisodeListItemDto({
      id,
      show: { id: showId, name: showNames.get(showId) ?? "" },
      defaultLocale,
      live: own.find((row) => LIVE_STATES.includes(row.state)) ?? null,
      working: own.find((row) => !LIVE_STATES.includes(row.state)) ?? null,
      links: links.get(id) ?? [],
    });
  });
  return { items: items.sort(byPublishedOnDescending) };
}
