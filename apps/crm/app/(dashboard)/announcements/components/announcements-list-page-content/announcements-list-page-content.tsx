"use client";

import { type AnnouncementListItemDto, PERMISSIONS } from "@ancla/contracts";
import { Plus } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { AnnouncementRow } from "../announcement-row";

const announcementsListPageContentAnnouncementsPage = {
  container: cn("flex flex-col gap-[18px]"),
  intro: cn("flex flex-wrap items-center gap-4"),
  description: cn("min-w-60 flex-1 text-[14.5px] leading-normal text-[var(--tinta-suave)]"),
  icon: cn("size-4"),
  list: cn("flex flex-col gap-1"),
  legend: cn("flex justify-end gap-4 px-3 text-xs font-bold text-[var(--tinta-apagada)]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface AnnouncementsListPageContentProps {
  announcements: readonly AnnouncementListItemDto[];
  timezone: string;
}

/** The announcements the site shows in its modal: their period, state and priority. */
export function AnnouncementsListPageContent({
  announcements,
  timezone,
}: AnnouncementsListPageContentProps) {
  const access = useAccess();

  return (
    <div className={announcementsListPageContentAnnouncementsPage.container}>
      <div className={announcementsListPageContentAnnouncementsPage.intro}>
        <span className={announcementsListPageContentAnnouncementsPage.description}>
          Los avisos que la web muestra en una ventana durante su período: uno por visita, el de
          mayor prioridad primero. Las fechas van en la hora de la iglesia ({timezone}).
        </span>
        {can(access, PERMISSIONS.announcements.create) ? (
          <BoardButton
            data-testid="announcement-new"
            href={getChurchRoutePath("announcements", "new")}
            variant="primary"
          >
            <Plus
              aria-hidden="true"
              className={announcementsListPageContentAnnouncementsPage.icon}
            />
            Nuevo aviso
          </BoardButton>
        ) : null}
      </div>
      <BoardCard>
        {announcements.length === 0 ? (
          <p className={announcementsListPageContentAnnouncementsPage.empty}>
            Todavía no hay avisos.
          </p>
        ) : (
          <div className={announcementsListPageContentAnnouncementsPage.list}>
            <div
              aria-hidden="true"
              className={announcementsListPageContentAnnouncementsPage.legend}
            >
              <span>Estado</span>
              <span>Prioridad</span>
            </div>
            {announcements.map((announcement) => (
              <AnnouncementRow
                announcement={announcement}
                key={announcement.id}
                timezone={timezone}
              />
            ))}
          </div>
        )}
      </BoardCard>
    </div>
  );
}
