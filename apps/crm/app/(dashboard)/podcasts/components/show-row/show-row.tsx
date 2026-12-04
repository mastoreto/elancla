import type { PodcastShowDto } from "@ancla/contracts";
import Link from "next/link";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { podcastShowName } from "../../utils/podcastShowName";

const showRowPodcastsPage = {
  container: cn(
    "flex min-w-0 flex-col gap-0.5 rounded-[20px] px-3 py-2.5 transition-colors",
    "hover:bg-[var(--oro-50)] focus-visible:bg-[var(--oro-50)]",
  ),
  name: cn("truncate text-[15px] font-bold"),
  meta: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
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

/** One show of the list: its name, hosts and how many episodes it has. */
export function ShowRow({ show, defaultLocale, canEdit }: ShowRowProps) {
  const hosts = show.hosts.map((host) => host.name).join(", ");
  const content = (
    <>
      <span className={showRowPodcastsPage.name}>{podcastShowName(show, defaultLocale)}</span>
      <span className={showRowPodcastsPage.meta}>
        {[hosts, describeEpisodeCount(show.episodeCount)].filter(Boolean).join(" · ")}
      </span>
    </>
  );
  if (!canEdit) {
    return (
      <div className={showRowPodcastsPage.container} data-testid="show-row">
        {content}
      </div>
    );
  }
  return (
    <Link
      className={showRowPodcastsPage.container}
      data-testid="show-row"
      href={getChurchRoutePath("podcasts", "shows", show.id)}
    >
      {content}
    </Link>
  );
}
