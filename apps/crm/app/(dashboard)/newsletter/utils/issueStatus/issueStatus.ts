import type { NewsletterIssueStatus } from "@ancla/contracts";
import type { StatusPillTone } from "@/components/dashboard/board/status-pill";

const ISSUE_STATUS_LABELS = {
  DRAFT: "Borrador",
  SENDING: "Enviando",
  SENT: "Enviado",
} as const satisfies Record<NewsletterIssueStatus, string>;

const ISSUE_STATUS_TONES = {
  DRAFT: "ink",
  SENDING: "gold",
  SENT: "green",
} as const satisfies Record<NewsletterIssueStatus, StatusPillTone>;

export function issueStatusLabel(status: NewsletterIssueStatus): string {
  return ISSUE_STATUS_LABELS[status];
}

export function issueStatusTone(status: NewsletterIssueStatus): StatusPillTone {
  return ISSUE_STATUS_TONES[status];
}
