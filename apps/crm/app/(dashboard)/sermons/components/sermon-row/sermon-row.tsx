import type { SermonListItemDto } from "@ancla/contracts";
import Link from "next/link";
import { BoardTableRow, boardTableRowLinkClass } from "@/components/dashboard/board/board-table";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { stateLabel, stateTone } from "@/components/editorial/editorial-status-bar";
import { getChurchRoutePath } from "@/lib/church";
import { formatCount, formatShortDate } from "@/lib/format-content";
import { cn } from "@/lib/utils";
import { sermonEffectiveState } from "../../utils/sermonEffectiveState";

/** Shared by the table head and every row so the columns stay aligned. */
export const SERMONS_TABLE_COLUMNS = "90px minmax(0,2.4fr) minmax(0,1fr) 110px";
export const SERMONS_TABLE_HEADERS = ["Fecha", "Título · Serie · Predicador", "Estado", "Vistas"];

const sermonRowSermonsPage = {
  date: cn("text-[13px] text-[var(--tinta-suave)] tabular-nums"),
  main: cn("flex min-w-0 basis-full flex-col gap-0.5 sm:basis-auto"),
  title: cn("truncate text-[15px] font-bold", boardTableRowLinkClass),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  meta: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  views: cn("text-[13px] text-[var(--tinta-suave)] tabular-nums"),
};

interface SermonRowProps {
  sermon: SermonListItemDto;
}

/** One sermon of the table: date, title, series and preacher, editorial state and platform views. */
export function SermonRow({ sermon }: SermonRowProps) {
  const state = sermonEffectiveState(sermon);
  const meta = [sermon.series?.title, sermon.preacher?.name].filter(Boolean).join(" · ");
  return (
    <BoardTableRow columns={SERMONS_TABLE_COLUMNS} data-testid="sermon-row">
      <span className={sermonRowSermonsPage.date}>
        {formatShortDate(sermon.preachedOn ?? undefined)}
      </span>
      <span className={sermonRowSermonsPage.main}>
        <Link
          className={cn(sermonRowSermonsPage.title, !sermon.title && sermonRowSermonsPage.untitled)}
          href={getChurchRoutePath("sermons", sermon.id)}
        >
          {sermon.title ?? "Sin título"}
        </Link>
        {meta ? <span className={sermonRowSermonsPage.meta}>{meta}</span> : null}
      </span>
      <span>
        <StatusPill tone={stateTone(state)}>{stateLabel(state)}</StatusPill>
      </span>
      <span className={sermonRowSermonsPage.views} title="Vistas en YouTube">
        {formatCount(sermon.platform?.viewCount ?? undefined)}
      </span>
    </BoardTableRow>
  );
}
