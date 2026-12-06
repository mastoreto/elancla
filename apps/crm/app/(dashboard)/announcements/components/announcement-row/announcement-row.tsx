import type { AnnouncementListItemDto } from "@ancla/contracts";
import Link from "next/link";
import { BoardTableRow, boardTableRowLinkClass } from "@/components/dashboard/board/board-table";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { announcementStatusLabel, announcementStatusTone } from "../../utils/announcementStatus";
import { formatAnnouncementPeriod } from "../../utils/formatAnnouncementPeriod";

/** Shared by the table head and every row so the columns stay aligned. */
export const ANNOUNCEMENTS_TABLE_COLUMNS = "minmax(0,2fr) minmax(0,1.6fr) minmax(0,1fr) 90px";
export const ANNOUNCEMENTS_TABLE_HEADERS = ["Título", "Vigencia", "Estado", "Prioridad"];

const announcementRowAnnouncementsPage = {
  title: cn(
    "min-w-0 basis-full truncate text-[15px] font-bold sm:basis-auto",
    boardTableRowLinkClass,
  ),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  period: cn("truncate text-[13px] text-[var(--tinta-suave)]"),
  priority: cn("text-[13px] text-[var(--tinta-suave)] tabular-nums"),
};

interface AnnouncementRowProps {
  announcement: AnnouncementListItemDto;
  timezone: string;
}

/** One announcement of the table: title, period in the organization's zone, state and priority. */
export function AnnouncementRow({ announcement, timezone }: AnnouncementRowProps) {
  return (
    <BoardTableRow columns={ANNOUNCEMENTS_TABLE_COLUMNS} data-testid="announcement-row">
      <Link
        className={cn(
          announcementRowAnnouncementsPage.title,
          !announcement.title && announcementRowAnnouncementsPage.untitled,
        )}
        href={getChurchRoutePath("announcements", announcement.id)}
      >
        {announcement.title ?? "Sin título"}
      </Link>
      <span className={announcementRowAnnouncementsPage.period}>
        {formatAnnouncementPeriod(announcement.startsAt, announcement.endsAt, timezone)}
      </span>
      <span>
        <StatusPill tone={announcementStatusTone(announcement.status)}>
          {announcementStatusLabel(announcement.status)}
        </StatusPill>
      </span>
      <span className={announcementRowAnnouncementsPage.priority} title="Prioridad">
        {announcement.priority ?? "—"}
      </span>
    </BoardTableRow>
  );
}
