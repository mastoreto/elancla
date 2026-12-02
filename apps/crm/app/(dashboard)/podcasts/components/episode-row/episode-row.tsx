import type { PodcastEpisodeListItemDto } from "@ancla/contracts";
import Link from "next/link";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { stateLabel, stateTone } from "@/components/editorial/editorial-status-bar";
import { getChurchRoutePath } from "@/lib/church";
import { formatCount, formatShortDate } from "@/lib/format-content";
import { cn } from "@/lib/utils";
import { episodeEffectiveState } from "../../utils/episodeEffectiveState";
import { episodeNumberLabel } from "../../utils/episodeNumberLabel";
import { youtubeLinkOf } from "../../utils/youtubeLinkOf";

const episodeRowPodcastsPage = {
  container: cn(
    "flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-[20px] px-3 py-2.5 transition-colors",
    "hover:bg-[var(--oro-50)] focus-visible:bg-[var(--oro-50)]",
  ),
  date: cn("w-16 text-[13px] text-[var(--tinta-suave)]"),
  main: cn("flex min-w-0 flex-1 basis-60 flex-col gap-0.5"),
  title: cn("truncate text-[15px] font-bold"),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  meta: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  views: cn("w-20 text-right text-[13px] text-[var(--tinta-suave)]"),
};

interface EpisodeRowProps {
  episode: PodcastEpisodeListItemDto;
}

/** One episode of the list: date, title, show and number, editorial state and YouTube views. */
export function EpisodeRow({ episode }: EpisodeRowProps) {
  const state = episodeEffectiveState(episode);
  const meta = [episode.show.name, episodeNumberLabel(episode.season, episode.number)]
    .filter(Boolean)
    .join(" · ");
  const youtube = youtubeLinkOf(episode.links);
  return (
    <Link
      className={episodeRowPodcastsPage.container}
      data-testid="episode-row"
      href={getChurchRoutePath("podcasts", "episodes", episode.id)}
    >
      <span className={episodeRowPodcastsPage.date}>
        {formatShortDate(episode.publishedOn ?? undefined)}
      </span>
      <span className={episodeRowPodcastsPage.main}>
        <span
          className={cn(
            episodeRowPodcastsPage.title,
            !episode.title && episodeRowPodcastsPage.untitled,
          )}
        >
          {episode.title ?? "Sin título"}
        </span>
        <span className={episodeRowPodcastsPage.meta}>{meta}</span>
      </span>
      <StatusPill tone={stateTone(state)}>{stateLabel(state)}</StatusPill>
      <span className={episodeRowPodcastsPage.views} title="Vistas en YouTube">
        {formatCount(youtube?.viewCount ?? undefined)}
      </span>
    </Link>
  );
}
