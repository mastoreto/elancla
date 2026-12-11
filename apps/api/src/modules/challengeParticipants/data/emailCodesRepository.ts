import type { Prisma } from "@ancla/db";

export function countActiveEmailCodes(
  tx: Prisma.TransactionClient,
  organizationId: string,
  email: string,
  now: Date,
): Promise<number> {
  return tx.challengeEmailCode.count({
    where: { organizationId, email, usedAt: null, expiresAt: { gt: now } },
  });
}

export function createEmailCodeRow(
  tx: Prisma.TransactionClient,
  data: {
    organizationId: string;
    email: string;
    displayName: string | null;
    codeHash: string;
    expiresAt: Date;
  },
): Promise<unknown> {
  return tx.challengeEmailCode.create({ data });
}

/** The latest code of an email that can still be used. */
export function findLatestEmailCode(
  tx: Prisma.TransactionClient,
  organizationId: string,
  email: string,
  now: Date,
) {
  return tx.challengeEmailCode.findFirst({
    where: { organizationId, email, usedAt: null, expiresAt: { gt: now } },
    orderBy: { createdAt: "desc" },
    select: { id: true, codeHash: true, attempts: true, displayName: true },
  });
}

export async function recordFailedAttempt(
  tx: Prisma.TransactionClient,
  id: string,
): Promise<void> {
  await tx.challengeEmailCode.update({
    where: { id },
    data: { attempts: { increment: 1 } },
  });
}

/** Using one code spends every pending code of that email. */
export async function spendEmailCodes(
  tx: Prisma.TransactionClient,
  organizationId: string,
  email: string,
  now: Date,
): Promise<void> {
  await tx.challengeEmailCode.updateMany({
    where: { organizationId, email, usedAt: null },
    data: { usedAt: now },
  });
}
