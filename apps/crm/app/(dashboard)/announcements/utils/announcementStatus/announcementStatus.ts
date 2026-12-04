import type { AnnouncementStatus } from "@ancla/contracts";
import type { StatusPillTone } from "@/components/dashboard/board/status-pill";

const STATUS_LABELS: Record<AnnouncementStatus, string> = {
  draft: "Borrador",
  in_review: "En revisión",
  paused: "Pausado",
  scheduled: "Programado",
  active: "Vigente",
  expired: "Vencido",
};

const STATUS_TONES: Record<AnnouncementStatus, StatusPillTone> = {
  draft: "ink",
  in_review: "gold",
  paused: "rose",
  scheduled: "gold",
  active: "green",
  expired: "ink",
};

export function announcementStatusLabel(status: AnnouncementStatus): string {
  return STATUS_LABELS[status];
}

export function announcementStatusTone(status: AnnouncementStatus): StatusPillTone {
  return STATUS_TONES[status];
}
