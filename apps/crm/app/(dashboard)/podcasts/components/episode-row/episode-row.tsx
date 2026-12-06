import type { PodcastEpisodeListItemDto } from "@ancla/contracts";
import Link from "next/link";
import { BoardTableRow, boardTableRowLinkClass } from "@/components/dashboard/board/board-table";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { stateLabel, stateTone } from "@/components/editorial/editorial-status-bar";
import { getChurchRoutePath } from "@/lib/church";
import { formatCount, formatShortDate } from "@/lib/format-content";
import { cn } from "@/lib/utils";
import { episodeEffectiveState } from "../../utils/episodeEffectiveState";
import { episodeNumberLabel } from "../../utils/episodeNumberLabel";
import { youtubeLinkOf } from "../../utils/youtubeLinkOf";

/** Shared by the table head and every row so the columns stay aligned. */
export const EPISODES_TABLE_COLUMNS = "90px minmax(0,2.4fr) minmax(0,1fr) 110px";
export const EPISODES_TABLE_HEADERS = ["Fecha", "Título · Programa", "Estado", "Vistas"];

const episodeRowPodcastsPage = {
  date: cn("text-[13px] text-[var(--tinta-suave)] tabular-nums"),
  main: cn("flex min-w-0 basis-full flex-col gap-0.5 sm:basis-auto"),
  title: cn("truncate text-[15px] font-bold", boardTableRowLinkClass),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  meta: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  views: cn("text-[13px] text-[var(--tinta-suave)] tabular-nums"),
};

interface EpisodeRowProps {
  episode: PodcastEpisodeListItemDto;
}

/** One episode of the table: date, title, show and number, editorial state and YouTube views. */
export function EpisodeRow({ episode }: EpisodeRowProps) {
  const state = episodeEffectiveState(episode);
  const meta = [episode.show.name, episodeNumberLabel(episode.season, episode.number)]
    .filter(Boolean)
    .join(" · ");
  const youtube = youtubeLinkOf(episode.links);
  return (
    <BoardTableRow columns={EPISODES_TABLE_COLUMNS} data-testid="episode-row">
      <span className={episodeRowPodcastsPage.date}>
        {formatShortDate(episode.publishedOn ?? undefined)}
      </span>
      <span className={episodeRowPodcastsPage.main}>
        <Link
          className={cn(
            episodeRowPodcastsPage.title,
            !episode.title && episodeRowPodcastsPage.untitled,
          )}
          href={getChurchRoutePath("podcasts", "episodes", episode.id)}
        >
          {episode.title ?? "Sin título"}
        </Link>
        <span className={episodeRowPodcastsPage.meta}>{meta}</span>
      </span>
      <span>
        <StatusPill tone={stateTone(state)}>{stateLabel(state)}</StatusPill>
      </span>
      <span className={episodeRowPodcastsPage.views} title="Vistas en YouTube">
        {formatCount(youtube?.viewCount ?? undefined)}
      </span>
    </BoardTableRow>
  );
}
