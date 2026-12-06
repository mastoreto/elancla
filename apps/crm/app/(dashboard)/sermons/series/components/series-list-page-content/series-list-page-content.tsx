import type { SermonSeriesDto } from "@ancla/contracts";
import { Plus } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { ImportSeriesDialog } from "../import-series-dialog";
import { SERIES_TABLE_COLUMNS, SERIES_TABLE_HEADERS, SeriesRow } from "../series-row";

const seriesListPageContentSermonsPage = {
  actions: cn("flex flex-wrap gap-2"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
  icon: cn("size-4"),
};

interface SeriesListPageContentProps {
  series: readonly SermonSeriesDto[];
  defaultLocale: string;
}

/** The sermon series, with the actions to create one, import a YouTube list or edit and delete. */
export function SeriesListPageContent({ series, defaultLocale }: SeriesListPageContentProps) {
  return (
    <BoardCard data-testid="series-list">
      <BoardCardHeader
        action={
          <div className={seriesListPageContentSermonsPage.actions}>
            <BoardButton href={getChurchRoutePath("sermons")} variant="ghost">
              Volver
            </BoardButton>
            <ImportSeriesDialog />
            <BoardButton
              data-testid="series-new"
              href={getChurchRoutePath("sermons", "series", "new")}
              variant="primary"
            >
              <Plus aria-hidden="true" className={seriesListPageContentSermonsPage.icon} />
              Nueva serie
            </BoardButton>
          </div>
        }
        subtitle="Agrupan sermones que se predican en orden. Una serie con sermones no se puede borrar."
        title="Series de sermones"
      />
      {series.length === 0 ? (
        <p className={seriesListPageContentSermonsPage.empty}>Todavía no hay series.</p>
      ) : (
        <>
          <BoardTableHead columns={SERIES_TABLE_COLUMNS} labels={SERIES_TABLE_HEADERS} />
          <BoardTableList>
            {series.map((item) => (
              <SeriesRow defaultLocale={defaultLocale} key={item.id} series={item} />
            ))}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}
