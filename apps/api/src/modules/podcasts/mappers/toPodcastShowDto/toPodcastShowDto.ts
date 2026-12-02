import type { PodcastShowDto } from "@ancla/contracts";
import { toMediaFileDto } from "../../../media";
import type { ShowRow } from "../../data";

/** `publicBaseUrl` is injected: the mapper does not read the environment. */
export function toPodcastShowDto(
  row: ShowRow,
  publicBaseUrl: string,
): PodcastShowDto {
  return {
    id: row.id,
    version: row.version,
    order: row.order,
    cover: row.coverMedia
      ? toMediaFileDto(row.coverMedia, publicBaseUrl)
      : null,
    hosts: row.hosts
      .map(({ personProfile }) => personProfile)
      .sort((a, b) => a.name.localeCompare(b.name)),
    episodeCount: row._count.episodes,
    translations: Object.fromEntries(
      row.translations.map(({ locale, name, slug, description }) => [
        locale,
        { name, slug, description },
      ]),
    ),
  };
}
