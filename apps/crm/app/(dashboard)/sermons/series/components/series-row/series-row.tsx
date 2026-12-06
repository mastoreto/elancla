import type { SermonSeriesDto } from "@ancla/contracts";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import {
  BoardTableRow,
  boardTableRaisedClass,
  boardTableRowLinkClass,
} from "@/components/dashboard/board/board-table";
import { rowIconButtonClass } from "@/components/dashboard/board/row-icon-button";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { sermonSeriesTitle } from "../../../utils/sermonSeriesTitle";
import { describeSeriesCount, describeSeriesRange } from "../../utils/seriesSummary";
import { DeleteSeriesDialog } from "../delete-series-dialog";

/** Shared by the table head and every row so the columns stay aligned. */
export const SERIES_TABLE_COLUMNS = "minmax(0,2.6fr) 60px";
export const SERIES_TABLE_HEADERS = ["Serie · Sermones · Fechas", "Acciones"];

const seriesRowSermonsPage = {
  link: cn(
    "flex min-w-0 basis-full flex-col gap-0.5 focus-visible:outline-none sm:basis-auto",
    boardTableRowLinkClass,
  ),
  title: cn("truncate text-[15px] font-bold"),
  meta: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  actions: cn("flex justify-end", boardTableRaisedClass),
  icon: cn("size-4"),
};

interface SeriesRowProps {
  series: SermonSeriesDto;
  defaultLocale: string;
}

/** One series of the list: title, how many sermons it has and over which dates; edit and delete. */
export function SeriesRow({ series, defaultLocale }: SeriesRowProps) {
  const title = sermonSeriesTitle(series, defaultLocale);
  const meta = [
    describeSeriesCount(series),
    describeSeriesRange(series),
    series.youtubePlaylistId ? "Lista de YouTube" : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <BoardTableRow columns={SERIES_TABLE_COLUMNS} data-testid="series-row">
      <Link
        className={seriesRowSermonsPage.link}
        data-testid="series-row-link"
        href={getChurchRoutePath("sermons", "series", series.id)}
      >
        <span className={seriesRowSermonsPage.title}>{title}</span>
        <span className={seriesRowSermonsPage.meta}>{meta}</span>
      </Link>
      <div className={seriesRowSermonsPage.actions}>
        <DeleteSeriesDialog
          seriesId={series.id}
          trigger={
            <button
              aria-label={`Eliminar ${title}`}
              className={rowIconButtonClass}
              data-testid="series-row-delete"
              type="button"
            >
              <Trash2 aria-hidden="true" className={seriesRowSermonsPage.icon} />
            </button>
          }
        />
      </div>
    </BoardTableRow>
  );
}
