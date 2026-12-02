import type { SummaryLayoutBody } from "@ancla/contracts";
import { db } from "@ancla/db";

/** Account facts that are not part of the session payload. */
export function findAccountSnapshot(userId: string) {
  return db.user.findUnique({
    where: { id: userId },
    select: {
      image: true,
      twoFactorEnabled: true,
      accounts: { select: { providerId: true, password: true } },
    },
  });
}

export type AccountSnapshot = NonNullable<
  Awaited<ReturnType<typeof findAccountSnapshot>>
>;

export async function findSummaryLayout(userId: string): Promise<unknown> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { summaryLayout: true },
  });
  return user?.summaryLayout ?? null;
}

export async function saveSummaryLayout(
  userId: string,
  layout: SummaryLayoutBody,
): Promise<void> {
  await db.user.update({
    where: { id: userId },
    data: { summaryLayout: layout },
  });
}
