import type {
  ChallengeQuestionStatus,
  OpenQuestionContent,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

export type OpenQuestionRow = Prisma.ChallengeOpenQuestionGetPayload<object>;

/** The open questions of a day in one language, in the order they were written. */
export function listOpenQuestionRows(
  organizationId: string,
  devotionalId: string,
  locale: string,
): Promise<OpenQuestionRow[]> {
  return db.challengeOpenQuestion.findMany({
    where: { organizationId, devotionalId, locale },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}

export function findOpenQuestionRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<OpenQuestionRow | null> {
  return client.challengeOpenQuestion.findFirst({
    where: { id, organizationId },
  });
}

export interface NewOpenQuestion extends OpenQuestionContent {
  devotionalId: string;
  locale: string;
  source: "AI" | "AUTHOR";
  status: ChallengeQuestionStatus;
  model: string | null;
}

/** What the pastoral writes is approved at once; what the AI proposes waits for review. */
export async function createOpenQuestionRows(
  client: Client,
  organizationId: string,
  questions: readonly NewOpenQuestion[],
): Promise<OpenQuestionRow[]> {
  return Promise.all(
    questions.map((question) =>
      client.challengeOpenQuestion.create({
        data: { organizationId, ...question },
      }),
    ),
  );
}

export function updateOpenQuestionContent(
  client: Client,
  organizationId: string,
  id: string,
  content: OpenQuestionContent,
): Promise<OpenQuestionRow> {
  return client.challengeOpenQuestion.update({
    where: { id, organizationId },
    data: content,
  });
}

export function updateOpenQuestionStatus(
  client: Client,
  organizationId: string,
  id: string,
  status: ChallengeQuestionStatus,
): Promise<OpenQuestionRow> {
  return client.challengeOpenQuestion.update({
    where: { id, organizationId },
    data: { status },
  });
}

/**
 * The approved open questions of a day in the first of `locales` that has any, the least served
 * first. What a participant is dealt comes from here.
 */
export async function listApprovedOpenQuestionRows(
  devotionalId: string,
  locales: readonly string[],
): Promise<OpenQuestionRow[]> {
  for (const locale of locales) {
    const rows = await db.challengeOpenQuestion.findMany({
      where: { devotionalId, locale, status: "APPROVED" },
      orderBy: [{ timesServed: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    });
    if (rows.length > 0) return rows;
  }
  return [];
}

/** The switch that serves open questions; off until the pastoral turns it on. */
export async function findOpenQuestionsEnabled(
  organizationId: string,
): Promise<boolean> {
  const row = await db.challengeSettings.findUnique({
    where: { organizationId },
    select: { openQuestionsEnabled: true },
  });
  return row?.openQuestionsEnabled ?? false;
}

export async function saveOpenQuestionsEnabled(
  client: Client,
  organizationId: string,
  enabled: boolean,
): Promise<void> {
  await client.challengeSettings.upsert({
    where: { organizationId },
    create: { organizationId, openQuestionsEnabled: enabled },
    update: { openQuestionsEnabled: enabled },
  });
}
