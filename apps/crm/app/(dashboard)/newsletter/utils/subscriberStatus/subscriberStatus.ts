import type { NewsletterSubscriberStatus } from "@ancla/contracts";
import type { StatusPillTone } from "@/components/dashboard/board/status-pill";

const SUBSCRIBER_STATUS_LABELS = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmado",
  UNSUBSCRIBED: "Dado de baja",
} as const satisfies Record<NewsletterSubscriberStatus, string>;

const SUBSCRIBER_STATUS_TONES = {
  PENDING: "gold",
  CONFIRMED: "green",
  UNSUBSCRIBED: "ink",
} as const satisfies Record<NewsletterSubscriberStatus, StatusPillTone>;

export function subscriberStatusLabel(status: NewsletterSubscriberStatus): string {
  return SUBSCRIBER_STATUS_LABELS[status];
}

export function subscriberStatusTone(status: NewsletterSubscriberStatus): StatusPillTone {
  return SUBSCRIBER_STATUS_TONES[status];
}
