import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";
import Link from "next/link";
import { BoardTableRow, boardTableRowLinkClass } from "@/components/dashboard/board/board-table";
import { EditorialStatePills } from "@/components/editorial/editorial-state-pills";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";

/** Shared by the table head and every row so the columns stay aligned. */
export const DEVOTIONALS_TABLE_COLUMNS =
  "70px minmax(0,2fr) minmax(0,1.2fr) minmax(0,1.2fr) minmax(0,1.4fr)";
export const DEVOTIONALS_TABLE_HEADERS = ["Día", "Título", "Autor", "Publicación", "Estado"];

const devotionalRowChallengesPage = {
  day: cn("text-[15px] font-bold tabular-nums"),
  title: cn("min-w-0 truncate text-[15px] font-bold", boardTableRowLinkClass),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  muted: cn("truncate text-[13px] text-[var(--tinta-suave)]"),
};

interface DevotionalRowProps {
  devotional: ChallengeDevotionalListItemDto;
  authorName: string | null;
  timezone: string;
}

function formatReleaseAt(releaseAt: string | null, timezone: string): string {
  if (!releaseAt) return "—";
  return new Intl.DateTimeFormat("es", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  }).format(new Date(releaseAt));
}

/** One devotional of the edition: day, title, author, when it goes out and its state. */
export function DevotionalRow({ devotional, authorName, timezone }: DevotionalRowProps) {
  return (
    <BoardTableRow columns={DEVOTIONALS_TABLE_COLUMNS} data-testid="challenge-devotional-row">
      <span className={devotionalRowChallengesPage.day}>{devotional.day ?? "—"}</span>
      <Link
        className={cn(
          devotionalRowChallengesPage.title,
          !devotional.title && devotionalRowChallengesPage.untitled,
        )}
        href={getChurchRoutePath("challenges", "devotionals", devotional.id)}
      >
        {devotional.title ?? "Sin título"}
      </Link>
      <span className={devotionalRowChallengesPage.muted}>{authorName ?? "—"}</span>
      <span className={devotionalRowChallengesPage.muted}>
        {formatReleaseAt(devotional.releaseAt, timezone)}
      </span>
      <EditorialStatePills live={devotional.live} working={devotional.working} />
    </BoardTableRow>
  );
}
