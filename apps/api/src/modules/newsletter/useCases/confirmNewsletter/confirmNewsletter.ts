import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { writeAudit } from "../../../../core/audit";
import { withTransaction } from "../../../../core/db";
import { findSubscriberByConfirmHash, updateSubscriberRow } from "../../data";
import { hashConfirmToken, InvalidNewsletterTokenError } from "../../domain";
import { anonymousAuditSource } from "../anonymousAuditSource";

/**
 * The person confirms from the link of their email: this is the real opt-in. An invented, expired
 * or unsubscribed-since token is the same 410. Confirming twice is fine (the second is a no-op).
 */
export async function confirmNewsletter(input: {
  organizationId: string;
  token: string;
  headers: Headers;
  now?: Date;
}): Promise<void> {
  const { organizationId, token, headers } = input;
  const now = input.now ?? new Date();
  const subscriber = await findSubscriberByConfirmHash(
    db,
    organizationId,
    hashConfirmToken(token),
  );
  const expired =
    !subscriber?.confirmTokenExpiresAt ||
    subscriber.confirmTokenExpiresAt.getTime() <= now.getTime();
  if (!subscriber || expired || subscriber.status === "UNSUBSCRIBED") {
    throw new InvalidNewsletterTokenError();
  }
  if (subscriber.status === "CONFIRMED") return;

  await withTransaction(db, async (tx) => {
    await updateSubscriberRow(tx, subscriber.id, {
      status: "CONFIRMED",
      confirmedAt: now,
    });
    await writeAudit(tx, anonymousAuditSource(headers, organizationId), {
      action: AUDIT_ACTIONS.newsletterSubscriber.confirmed,
      entity: { type: "newsletterSubscriber", id: subscriber.id },
      before: { status: subscriber.status },
      after: { status: "CONFIRMED" },
    });
  });
}
