import { db, type Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

/** The church's guide for the AI questions; empty when it never wrote one. */
export async function findQuestionGuide(
  organizationId: string,
  client: Client = db,
): Promise<string> {
  const row = await client.challengeSettings.findUnique({
    where: { organizationId },
    select: { questionGuide: true },
  });
  return row?.questionGuide ?? "";
}

export async function saveQuestionGuide(
  client: Client,
  organizationId: string,
  guide: string,
): Promise<void> {
  await client.challengeSettings.upsert({
    where: { organizationId },
    create: { organizationId, questionGuide: guide },
    update: { questionGuide: guide },
  });
}
