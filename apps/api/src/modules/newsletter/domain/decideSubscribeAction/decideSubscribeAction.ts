import type { NewsletterSubscriberStatus } from "@ancla/contracts";

/** A pending subscriber gets the confirmation again only after this long (stops mail bombing). */
export const RESEND_CONFIRMATION_AFTER_MS = 10 * 60 * 1000;

/**
 * - `create`: new email, a pending subscriber is made and the confirmation goes out.
 * - `resend`: still pending and the last email is old enough: new token, same consent.
 * - `restart`: they had unsubscribed: pending again with a new consent, and the confirmation goes out.
 * - `none`: already confirmed, or a recent confirmation is still on its way: nothing happens.
 */
export type SubscribeAction = "create" | "resend" | "restart" | "none";

/**
 * What to do with a request to subscribe, given what is known of that email. Whatever it is, the
 * caller answers the same: the response never tells whether the email was already there.
 */
export function decideSubscribeAction(
  status: NewsletterSubscriberStatus | null,
  confirmSentAt: Date | null,
  now: Date,
): SubscribeAction {
  if (status === null) return "create";
  if (status === "CONFIRMED") return "none";
  if (status === "UNSUBSCRIBED") return "restart";
  const sentRecently =
    confirmSentAt !== null &&
    now.getTime() - confirmSentAt.getTime() <= RESEND_CONFIRMATION_AFTER_MS;
  return sentRecently ? "none" : "resend";
}
