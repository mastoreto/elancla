import type { PodcastShowDto } from "@ancla/contracts";
import Link from "next/link";
import { BoardTableRow, boardTableRowLinkClass } from "@/components/dashboard/board/board-table";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { podcastShowName } from "../../utils/podcastShowName";

/** Shared by the table head and every row so the columns stay aligned. */
export const SHOWS_TABLE_COLUMNS = "minmax(0,1.6fr) minmax(0,1.6fr) 120px";
export const SHOWS_TABLE_HEADERS = ["Programa", "Conductores", "Episodios"];

const showRowPodcastsPage = {
  name: cn("min-w-0 basis-full truncate text-[15px] font-bold sm:basis-auto"),
  link: cn(boardTableRowLinkClass),
  muted: cn("truncate text-[13px] text-[var(--tinta-suave)]"),
};

interface ShowRowProps {
  show: PodcastShowDto;
  defaultLocale: string;
  /** Only editors open the show's editor; everyone else sees the row as text. */
  canEdit: boolean;
}

function describeEpisodeCount(count: number): string {
  if (count === 0) return "Sin episodios";
  return count === 1 ? "1 episodio" : `${count} episodios`;
}

/** One show of the table: its name, hosts and how many episodes it has. */
export function ShowRow({ show, defaultLocale, canEdit }: ShowRowProps) {
  const name = podcastShowName(show, defaultLocale);
  const hosts = show.hosts.map((host) => host.name).join(", ");
  return (
    <BoardTableRow columns={SHOWS_TABLE_COLUMNS} data-testid="show-row">
      <span className={showRowPodcastsPage.name}>
        {canEdit ? (
          <Link
            className={showRowPodcastsPage.link}
            href={getChurchRoutePath("podcasts", "shows", show.id)}
          >
            {name}
          </Link>
        ) : (
          name
        )}
      </span>
      <span className={showRowPodcastsPage.muted}>{hosts || "Sin conductores"}</span>
      <span className={showRowPodcastsPage.muted}>{describeEpisodeCount(show.episodeCount)}</span>
    </BoardTableRow>
  );
}
