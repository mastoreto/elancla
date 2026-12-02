import type { SermonListItemDto } from "@ancla/contracts";
import Link from "next/link";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { stateLabel, stateTone } from "@/components/editorial/editorial-status-bar";
import { getChurchRoutePath } from "@/lib/church";
import { formatCount, formatShortDate } from "@/lib/format-content";
import { cn } from "@/lib/utils";
import { sermonEffectiveState } from "../../utils/sermonEffectiveState";

const sermonRowSermonsPage = {
  container: cn(
    "flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-[20px] px-3 py-2.5 transition-colors",
    "hover:bg-[var(--oro-50)] focus-visible:bg-[var(--oro-50)]",
  ),
  date: cn("w-16 text-[13px] text-[var(--tinta-suave)]"),
  main: cn("flex min-w-0 flex-1 basis-60 flex-col gap-0.5"),
  title: cn("truncate text-[15px] font-bold"),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  meta: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  views: cn("w-20 text-right text-[13px] text-[var(--tinta-suave)]"),
};

interface SermonRowProps {
  sermon: SermonListItemDto;
}

/** One sermon of the list: date, title, series and preacher, editorial state and platform views. */
export function SermonRow({ sermon }: SermonRowProps) {
  const state = sermonEffectiveState(sermon);
  const meta = [sermon.series?.title, sermon.preacher?.name].filter(Boolean).join(" · ");
  return (
    <Link
      className={sermonRowSermonsPage.container}
      data-testid="sermon-row"
      href={getChurchRoutePath("sermons", sermon.id)}
    >
      <span className={sermonRowSermonsPage.date}>
        {formatShortDate(sermon.preachedOn ?? undefined)}
      </span>
      <span className={sermonRowSermonsPage.main}>
        <span
          className={cn(sermonRowSermonsPage.title, !sermon.title && sermonRowSermonsPage.untitled)}
        >
          {sermon.title ?? "Sin título"}
        </span>
        {meta ? <span className={sermonRowSermonsPage.meta}>{meta}</span> : null}
      </span>
      <StatusPill tone={stateTone(state)}>{stateLabel(state)}</StatusPill>
      <span className={sermonRowSermonsPage.views} title="Vistas en YouTube">
        {formatCount(sermon.platform?.viewCount ?? undefined)}
      </span>
    </Link>
  );
}
