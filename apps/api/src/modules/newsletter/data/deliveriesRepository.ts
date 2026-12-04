import { db } from "@ancla/db";

/** Records that the subscriber got the issue; recording it twice is harmless (the pair is the key). */
export async function recordDelivery(
  issueId: string,
  subscriberId: string,
): Promise<void> {
  await db.newsletterDelivery.createMany({
    data: [{ issueId, subscriberId }],
    skipDuplicates: true,
  });
}
