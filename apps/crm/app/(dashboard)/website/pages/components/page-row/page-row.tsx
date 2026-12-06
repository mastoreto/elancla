import type { SimplePageListItemDto } from "@ancla/contracts";
import Link from "next/link";
import { BoardTableRow, boardTableRowLinkClass } from "@/components/dashboard/board/board-table";
import { EditorialStatePills } from "@/components/editorial/editorial-state-pills";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";

/** Shared by the table head and every row so the columns stay aligned. */
export const PAGES_TABLE_COLUMNS = "minmax(0,2fr) minmax(0,1.4fr)";
export const PAGES_TABLE_HEADERS = ["Página", "Estado"];

const pageRowWebsitePage = {
  title: cn(
    "min-w-0 basis-full truncate text-[15px] font-bold sm:basis-auto",
    boardTableRowLinkClass,
  ),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
};

interface PageRowProps {
  page: SimplePageListItemDto;
}

/** One page of the table: its title and where it stands in the editorial workflow. */
export function PageRow({ page }: PageRowProps) {
  return (
    <BoardTableRow columns={PAGES_TABLE_COLUMNS}>
      <Link
        className={cn(pageRowWebsitePage.title, !page.title && pageRowWebsitePage.untitled)}
        href={getChurchRoutePath("website", "pages", page.id)}
      >
        {page.title ?? "Sin título"}
      </Link>
      <EditorialStatePills live={page.live} working={page.working} />
    </BoardTableRow>
  );
}
