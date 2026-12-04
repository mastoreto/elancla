import type {
  PodcastEpisodeListItemDto,
  PodcastEpisodeSnapshot,
} from "@ancla/contracts";
import { type RevisionRow, toRevisionSummaryDto } from "../../../editorial";
import { toPlatformLinkDto } from "../../../sermons";
import type { EpisodeLinkRow } from "../../data";

interface EpisodeListInput {
  id: string;
  show: { id: string; name: string };
  defaultLocale: string;
  live: RevisionRow | null;
  working: RevisionRow | null;
  links: readonly EpisodeLinkRow[];
}

/** The revision being edited wins over the published one: it is what the CRM list should show. */
export function toPodcastEpisodeListItemDto({
  id,
  show,
  defaultLocale,
  live,
  working,
  links,
}: EpisodeListInput): PodcastEpisodeListItemDto {
  const current = working ?? live;
  const snapshot = current?.snapshot as unknown as
    | PodcastEpisodeSnapshot
    | undefined;
  return {
    id,
    show,
    title: snapshot?.translations[defaultLocale]?.title ?? null,
    season: snapshot?.season ?? null,
    number: snapshot?.number ?? null,
    publishedOn: snapshot?.publishedOn ?? null,
    live: live ? toRevisionSummaryDto(live) : null,
    working: working ? toRevisionSummaryDto(working) : null,
    links: links.map(toPlatformLinkDto),
  };
}
