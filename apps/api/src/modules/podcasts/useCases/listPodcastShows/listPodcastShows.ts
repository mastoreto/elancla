import type { PodcastShowListDto } from "@ancla/contracts";
import { getStorageEnv } from "../../../../core/storage";
import { listShowRows } from "../../data";
import { toPodcastShowDto } from "../../mappers";

export async function listPodcastShows(
  organizationId: string,
): Promise<PodcastShowListDto> {
  const publicBaseUrl = getStorageEnv().MEDIA_PUBLIC_BASE_URL;
  const rows = await listShowRows(organizationId);
  return { items: rows.map((row) => toPodcastShowDto(row, publicBaseUrl)) };
}
