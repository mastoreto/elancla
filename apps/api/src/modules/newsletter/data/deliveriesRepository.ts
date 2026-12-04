import { db } from "@ancla/db";

/**
 * Claims the delivery before the email goes out: only the request that inserts the row sends it,
 * so two "Resume" clicks at once never mail anyone twice. `false` means another request has it.
 * ponytail: a crash between claim and send skips that one recipient; a sent-at column fixes it.
 */
export async function claimDelivery(
  issueId: string,
  subscriberId: string,
): Promise<boolean> {
  const { count } = await db.newsletterDelivery.createMany({
    data: [{ issueId, subscriberId }],
    skipDuplicates: true,
  });
  return count === 1;
}

/** Gives the delivery back after a failed send, so "Resume" tries that subscriber again. */
export async function releaseDelivery(
  issueId: string,
  subscriberId: string,
): Promise<void> {
  await db.newsletterDelivery.deleteMany({ where: { issueId, subscriberId } });
}
