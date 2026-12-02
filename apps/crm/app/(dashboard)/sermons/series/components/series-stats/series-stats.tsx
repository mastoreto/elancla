import type { SermonSeriesDto } from "@ancla/contracts";
import { cn } from "@/lib/utils";
import { describeSeriesCount, describeSeriesRange } from "../../utils/seriesSummary";

const seriesStatsSermonsPage = {
  container: cn("flex flex-col gap-1 rounded-[20px] bg-[var(--oro-50)] px-4 py-3.5"),
  title: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  line: cn("text-sm"),
  hint: cn("text-xs text-[var(--tinta-apagada)]"),
};

interface SeriesStatsProps {
  series: Pick<
    SermonSeriesDto,
    "sermonCount" | "plannedCount" | "firstPreachedOn" | "lastPreachedOn"
  >;
}

/** What the series holds today, computed by the API from its live sermons: read-only. */
export function SeriesStats({ series }: SeriesStatsProps) {
  const range = describeSeriesRange(series);
  return (
    <div className={seriesStatsSermonsPage.container} data-testid="series-stats">
      <span className={seriesStatsSermonsPage.title}>Sermones de la serie</span>
      <span className={seriesStatsSermonsPage.line} data-testid="series-count">
        {describeSeriesCount(series)}
      </span>
      <span className={seriesStatsSermonsPage.line} data-testid="series-range">
        {range ?? "Sin fechas todavía"}
      </span>
      <span className={seriesStatsSermonsPage.hint}>
        Se calcula con los sermones publicados; no se edita.
      </span>
    </div>
  );
}
