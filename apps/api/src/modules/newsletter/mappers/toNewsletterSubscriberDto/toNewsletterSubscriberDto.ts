import type { NewsletterSubscriberDto } from "@ancla/contracts";
import type { SubscriberRow } from "../../data";

const iso = (date: Date | null): string | null => date?.toISOString() ?? null;

/** Explicit field list: the token hash and its expiry never leave the API. */
export function toNewsletterSubscriberDto(
  row: SubscriberRow,
): NewsletterSubscriberDto {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    locale: row.locale,
    status: row.status,
    consentVersion: row.consentVersion,
    consentSource: row.consentSource,
    consentAt: row.consentAt.toISOString(),
    confirmedAt: iso(row.confirmedAt),
    unsubscribedAt: iso(row.unsubscribedAt),
    createdAt: row.createdAt.toISOString(),
  };
}
