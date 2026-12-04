import type { AnnouncementListItemDto } from "@ancla/contracts";
import Link from "next/link";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { announcementStatusLabel, announcementStatusTone } from "../../utils/announcementStatus";
import { formatAnnouncementPeriod } from "../../utils/formatAnnouncementPeriod";

const announcementRowAnnouncementsPage = {
  container: cn(
    "flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-[20px] px-3 py-2.5 transition-colors",
    "hover:bg-[var(--oro-50)] focus-visible:bg-[var(--oro-50)]",
  ),
  main: cn("flex min-w-0 flex-1 basis-60 flex-col gap-0.5"),
  title: cn("truncate text-[15px] font-bold"),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  period: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  priority: cn("w-12 text-right text-[13px] text-[var(--tinta-suave)]"),
};

interface AnnouncementRowProps {
  announcement: AnnouncementListItemDto;
  timezone: string;
}

/** One announcement of the list: title, period in the organization's zone, state and priority. */
export function AnnouncementRow({ announcement, timezone }: AnnouncementRowProps) {
  return (
    <Link
      className={announcementRowAnnouncementsPage.container}
      data-testid="announcement-row"
      href={getChurchRoutePath("announcements", announcement.id)}
    >
      <span className={announcementRowAnnouncementsPage.main}>
        <span
          className={cn(
            announcementRowAnnouncementsPage.title,
            !announcement.title && announcementRowAnnouncementsPage.untitled,
          )}
        >
          {announcement.title ?? "Sin título"}
        </span>
        <span className={announcementRowAnnouncementsPage.period}>
          {formatAnnouncementPeriod(announcement.startsAt, announcement.endsAt, timezone)}
        </span>
      </span>
      <StatusPill tone={announcementStatusTone(announcement.status)}>
        {announcementStatusLabel(announcement.status)}
      </StatusPill>
      <span className={announcementRowAnnouncementsPage.priority} title="Prioridad">
        {announcement.priority ?? "—"}
      </span>
    </Link>
  );
}
