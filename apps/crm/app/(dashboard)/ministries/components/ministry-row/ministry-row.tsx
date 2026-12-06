import type { MinistryListItemDto } from "@ancla/contracts";
import Link from "next/link";
import { BoardTableRow, boardTableRowLinkClass } from "@/components/dashboard/board/board-table";
import { EditorialStatePills } from "@/components/editorial/editorial-state-pills";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { DESTINATION_LABELS } from "../../data/ministryLabels";

/** Shared by the table head and every row so the columns stay aligned. */
export const MINISTRIES_TABLE_COLUMNS = "minmax(0,2.2fr) minmax(0,1.4fr) 120px 110px";
export const MINISTRIES_TABLE_HEADERS = [
  "Ministerio · Categoría",
  "Estado",
  "Destino",
  "En la landing",
];

const ministryRowMinistriesPage = {
  main: cn("flex min-w-0 basis-full flex-col gap-0.5 sm:basis-auto"),
  title: cn("truncate text-[15px] font-bold", boardTableRowLinkClass),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  meta: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  muted: cn("text-[13px] text-[var(--tinta-suave)]"),
};

interface MinistryRowProps {
  ministry: MinistryListItemDto;
  categoryName: string | undefined;
}

/** One ministry of the table: names, category, editorial state, destination and landing. */
export function MinistryRow({ ministry, categoryName }: MinistryRowProps) {
  const hasPublicTitle = ministry.title !== null;
  return (
    <BoardTableRow columns={MINISTRIES_TABLE_COLUMNS} data-testid="ministry-row">
      <span className={ministryRowMinistriesPage.main}>
        <Link
          className={cn(
            ministryRowMinistriesPage.title,
            !hasPublicTitle && ministryRowMinistriesPage.untitled,
          )}
          href={getChurchRoutePath("ministries", ministry.id)}
        >
          {ministry.title ?? ministry.name}
        </Link>
        <span className={ministryRowMinistriesPage.meta}>
          {[categoryName, hasPublicTitle ? ministry.name : null].filter(Boolean).join(" · ")}
        </span>
      </span>
      <EditorialStatePills live={ministry.live} working={ministry.working} />
      <span className={ministryRowMinistriesPage.muted}>
        {DESTINATION_LABELS[ministry.destination]}
      </span>
      <span className={ministryRowMinistriesPage.muted}>
        {ministry.showOnLanding ? "Sí" : "No"}
      </span>
    </BoardTableRow>
  );
}
