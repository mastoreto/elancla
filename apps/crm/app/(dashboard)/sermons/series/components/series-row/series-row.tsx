import type { SermonSeriesDto } from "@ancla/contracts";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { rowIconButtonClass } from "@/components/dashboard/board/row-icon-button";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { sermonSeriesTitle } from "../../../utils/sermonSeriesTitle";
import { describeSeriesCount, describeSeriesRange } from "../../utils/seriesSummary";
import { DeleteSeriesDialog } from "../delete-series-dialog";

const seriesRowSermonsPage = {
  container: cn(
    "flex items-center gap-3 rounded-[20px] px-3 py-2.5 transition-colors",
    "hover:bg-[var(--oro-50)] focus-within:bg-[var(--oro-50)]",
  ),
  link: cn("flex min-w-0 flex-1 flex-col gap-0.5 focus-visible:outline-none"),
  title: cn("truncate text-[15px] font-bold"),
  meta: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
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
    <div className={seriesRowSermonsPage.container} data-testid="series-row">
      <Link
        className={seriesRowSermonsPage.link}
        data-testid="series-row-link"
        href={getChurchRoutePath("sermons", "series", series.id)}
      >
        <span className={seriesRowSermonsPage.title}>{title}</span>
        <span className={seriesRowSermonsPage.meta}>{meta}</span>
      </Link>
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
  );
}
