import type { PodcastShowDto } from "@ancla/contracts";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { cn } from "@/lib/utils";
import { SHOWS_TABLE_COLUMNS, SHOWS_TABLE_HEADERS, ShowRow } from "../show-row";

const showsCardPodcastsPage = {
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
        <>
          <BoardTableHead columns={SHOWS_TABLE_COLUMNS} labels={SHOWS_TABLE_HEADERS} />
          <BoardTableList>
            {shows.map((show) => (
              <ShowRow canEdit={canEdit} defaultLocale={defaultLocale} key={show.id} show={show} />
            ))}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}
