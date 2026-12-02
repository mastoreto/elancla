import type { PlatformLinkDto } from "@ancla/contracts";
import { ExternalLink } from "lucide-react";
import Image from "next/image";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { formatCount } from "@/lib/format-content";
import { formatDuration } from "@/lib/formatDuration";
import { formatPlatformDate } from "@/lib/formatPlatformDate";
import { cn } from "@/lib/utils";

const THUMBNAIL_WIDTH = 192;
const THUMBNAIL_HEIGHT = 108;

const episodeYoutubeLinkPodcastsPage = {
  container: cn("flex flex-col gap-3.5"),
  body: cn("flex flex-wrap gap-4"),
  thumbnail: cn("h-[108px] w-48 shrink-0 rounded-xl bg-secondary object-cover"),
  facts: cn("grid flex-1 grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-4"),
  fact: cn("flex flex-col gap-0.5"),
  factLabel: cn("text-xs text-[var(--tinta-apagada)]"),
  factValue: cn("text-sm font-bold"),
  actions: cn("flex flex-wrap items-center gap-2.5"),
  note: cn("text-xs text-[var(--tinta-apagada)]"),
  icon: cn("size-4"),
};

interface EpisodeYoutubeLinkProps {
  link: PlatformLinkDto;
}

/** What YouTube says about the episode's video; it is read-only here (the video is its identity). */
export function EpisodeYoutubeLink({ link }: EpisodeYoutubeLinkProps) {
  const facts = [
    ["Duración", formatDuration(link.durationSeconds)],
    ["Vistas", formatCount(link.viewCount ?? undefined)],
    ["Fecha original", formatPlatformDate(link.platformPublishedAt)],
    ["Actualizado", formatPlatformDate(link.fetchedAt)],
  ] as const;

  return (
    <div className={episodeYoutubeLinkPodcastsPage.container} data-testid="episode-youtube">
      <div className={episodeYoutubeLinkPodcastsPage.body}>
        {link.thumbnailUrl ? (
          <Image
            alt=""
            className={episodeYoutubeLinkPodcastsPage.thumbnail}
            height={THUMBNAIL_HEIGHT}
            src={link.thumbnailUrl}
            unoptimized={true}
            width={THUMBNAIL_WIDTH}
          />
        ) : null}
        <dl className={episodeYoutubeLinkPodcastsPage.facts}>
          {facts.map(([label, value]) => (
            <div className={episodeYoutubeLinkPodcastsPage.fact} key={label}>
              <dt className={episodeYoutubeLinkPodcastsPage.factLabel}>{label}</dt>
              <dd className={episodeYoutubeLinkPodcastsPage.factValue}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className={episodeYoutubeLinkPodcastsPage.actions}>
        <BoardButton
          href={link.url}
          rel="noopener noreferrer"
          size="sm"
          target="_blank"
          variant="ghost"
        >
          <ExternalLink aria-hidden="true" className={episodeYoutubeLinkPodcastsPage.icon} />
          Ver en YouTube
        </BoardButton>
        <span className={episodeYoutubeLinkPodcastsPage.note}>
          El video de YouTube no se cambia: para otro video, crea otro episodio. Las vistas son solo
          internas.
        </span>
      </div>
    </div>
  );
}
