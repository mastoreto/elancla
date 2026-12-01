"use client";

import { PERMISSIONS, type SermonListItemDto } from "@ancla/contracts";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardPagination } from "@/components/dashboard/board/board-pagination";
import { ContentSectionTabs, paginate } from "@/components/dashboard/content";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import type { SermonFilters, SermonSeriesOption } from "../../types";
import { filterSermons, NO_SERMON_FILTERS } from "../../utils/filterSermons";
import { sermonPreacherOptions } from "../../utils/sermonPreacherOptions";
import { NewSermonDialog } from "../new-sermon-dialog";
import { SermonRow } from "../sermon-row";
import { SermonsToolbar } from "../sermons-toolbar";

const SERMONS_PAGE_SIZE = 20;

const sermonsListPageContentSermonsPage = {
  container: cn("flex flex-col gap-[18px]"),
  intro: cn("flex flex-wrap items-center gap-4"),
  description: cn("min-w-60 flex-1 text-[14.5px] leading-normal text-[var(--tinta-suave)]"),
  list: cn("flex flex-col gap-1"),
  legend: cn("flex justify-end gap-4 px-3 text-xs font-bold text-[var(--tinta-apagada)]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface SermonsListPageContentProps {
  sermons: readonly SermonListItemDto[];
  series: readonly SermonSeriesOption[];
}

export function SermonsListPageContent({ sermons, series }: SermonsListPageContentProps) {
  const access = useAccess();
  const [filters, setFilters] = useState<SermonFilters>(NO_SERMON_FILTERS);
  const [page, setPage] = useState(1);
  const filtered = filterSermons(sermons, filters);
  const paged = paginate(filtered, page, SERMONS_PAGE_SIZE);

  return (
    <div className={sermonsListPageContentSermonsPage.container}>
      <div className={sermonsListPageContentSermonsPage.intro}>
        <span className={sermonsListPageContentSermonsPage.description}>
          Las prédicas con video de YouTube: su estado editorial, su predicador y cuánto se ven.
        </span>
        {can(access, PERMISSIONS.sermons.edit) ? (
          <BoardButton
            data-testid="sermon-series-link"
            href={getChurchRoutePath("sermons", "series")}
            variant="outline"
          >
            Series
          </BoardButton>
        ) : null}
        {can(access, PERMISSIONS.sermons.create) ? <NewSermonDialog series={series} /> : null}
      </div>
      <ContentSectionTabs current="sermons" />
      <SermonsToolbar
        filters={filters}
        onFiltersChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        preachers={sermonPreacherOptions(sermons)}
        series={series}
      />
      <BoardCard>
        {paged.items.length === 0 ? (
          <p className={sermonsListPageContentSermonsPage.empty}>
            {sermons.length === 0
              ? "Todavía no hay sermones."
              : "Ningún sermón coincide con los filtros."}
          </p>
        ) : (
          <div className={sermonsListPageContentSermonsPage.list}>
            <div aria-hidden="true" className={sermonsListPageContentSermonsPage.legend}>
              <span>Estado</span>
              <span>Vistas</span>
            </div>
            {paged.items.map((sermon) => (
              <SermonRow key={sermon.id} sermon={sermon} />
            ))}
          </div>
        )}
        <BoardPagination
          onPageChange={setPage}
          page={paged.page}
          pageCount={paged.pageCount}
          pageSize={SERMONS_PAGE_SIZE}
          total={filtered.length}
        />
      </BoardCard>
    </div>
  );
}
