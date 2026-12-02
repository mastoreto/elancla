import type { PodcastShowDto } from "@ancla/contracts";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { cn } from "@/lib/utils";
import { ShowRow } from "../show-row";

const showsCardPodcastsPage = {
  list: cn("grid gap-1 md:grid-cols-2"),
  empty: cn("py-4 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface ShowsCardProps {
  shows: readonly PodcastShowDto[];
  defaultLocale: string;
  canEdit: boolean;
}

/** The shows of the church; each one opens its editor for whoever may edit. */
export function ShowsCard({ shows, defaultLocale, canEdit }: ShowsCardProps) {
  return (
    <BoardCard data-testid="shows-list">
      <BoardCardHeader
        subtitle="Cada episodio pertenece a un programa. Un programa con episodios no se puede borrar."
        title="Programas"
      />
      {shows.length === 0 ? (
        <p className={showsCardPodcastsPage.empty}>Todavía no hay programas.</p>
      ) : (
        <div className={showsCardPodcastsPage.list}>
          {shows.map((show) => (
            <ShowRow canEdit={canEdit} defaultLocale={defaultLocale} key={show.id} show={show} />
          ))}
        </div>
      )}
    </BoardCard>
  );
}
