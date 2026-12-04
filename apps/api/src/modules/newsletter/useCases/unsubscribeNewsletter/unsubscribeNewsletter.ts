import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { writeAudit } from "../../../../core/audit";
import { withTransaction } from "../../../../core/db";
import { getApiEnv } from "../../../../core/env";
import { findSubscriberById, updateSubscriberRow } from "../../data";
import {
  InvalidNewsletterTokenError,
  verifyUnsubscribeToken,
} from "../../domain";
import { anonymousAuditSource } from "../anonymousAuditSource";

/**
 * One-click unsubscribe with the token of the email: no session, and it opens only this door. A
 * token that is altered, of another church or of someone already erased is the same 410, and the
 * answer never carries the subscriber's data. Unsubscribing twice is fine.
 */
export async function unsubscribeNewsletter(input: {
  organizationId: string;
  token: string;
  headers: Headers;
  now?: Date;
}): Promise<void> {
  const { organizationId, token, headers } = input;
  const now = input.now ?? new Date();
  const subscriberId = verifyUnsubscribeToken(
    getApiEnv().NEWSLETTER_TOKEN_SECRET,
    token,
  );
  const subscriber = subscriberId
    ? await findSubscriberById(db, organizationId, subscriberId)
    : null;
  if (!subscriber) throw new InvalidNewsletterTokenError();
  if (subscriber.status === "UNSUBSCRIBED") return;

  await withTransaction(db, async (tx) => {
    await updateSubscriberRow(tx, subscriber.id, {
      status: "UNSUBSCRIBED",
      unsubscribedAt: now,
      confirmTokenHash: null,
      confirmTokenExpiresAt: null,
    });
    await writeAudit(tx, anonymousAuditSource(headers, organizationId), {
      action: AUDIT_ACTIONS.newsletterSubscriber.unsubscribed,
      entity: { type: "newsletterSubscriber", id: subscriber.id },
      before: { status: subscriber.status },
      after: { status: "UNSUBSCRIBED" },
    });
  });
}
