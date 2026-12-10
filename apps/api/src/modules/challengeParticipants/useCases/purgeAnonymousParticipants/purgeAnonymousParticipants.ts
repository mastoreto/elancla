import { db } from "@ancla/db";

/** Anonymous participants are kept this long after their last visit (D-62, Ley 18.331). */
export const ANONYMOUS_RETENTION_DAYS = 120;
const MS_PER_DAY = 86_400_000;

/** Erases anonymous participants not seen for the retention period; registered ones stay. */
export async function purgeAnonymousParticipants(now: Date): Promise<number> {
  const cutoff = new Date(
    now.getTime() - ANONYMOUS_RETENTION_DAYS * MS_PER_DAY,
  );
  const { count } = await db.challengeParticipant.deleteMany({
    where: { email: null, lastSeenAt: { lt: cutoff } },
  });
  await db.challengeEmailCode.deleteMany({ where: { expiresAt: { lt: now } } });
  return count;
}
