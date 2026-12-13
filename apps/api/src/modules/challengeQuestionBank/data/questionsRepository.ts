import type {
  ChallengeQuestionContent,
  ChallengeQuestionLevel,
  ChallengeQuestionStatus,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

export type QuestionRow = Prisma.ChallengeQuestionGetPayload<object>;

export interface NewQuestion extends ChallengeQuestionContent {
  devotionalId: string;
  locale: string;
  level: ChallengeQuestionLevel;
  model: string;
  batchId?: string;
}

/** The bank of a day in one language, by level and then in the order it was written. */
export function listQuestionRows(
  organizationId: string,
  devotionalId: string,
  locale: string,
): Promise<QuestionRow[]> {
  return db.challengeQuestion.findMany({
    where: { organizationId, devotionalId, locale },
    orderBy: [{ level: "asc" }, { createdAt: "asc" }, { id: "asc" }],
  });
}

export function findQuestionRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<QuestionRow | null> {
  return client.challengeQuestion.findFirst({ where: { id, organizationId } });
}

/** New AI questions wait for the pastoral review (PENDING). */
export async function createQuestionRows(
  client: Client,
  organizationId: string,
  questions: readonly NewQuestion[],
): Promise<void> {
  if (questions.length === 0) return;
  await client.challengeQuestion.createMany({
    data: questions.map((question) => ({
      organizationId,
      devotionalId: question.devotionalId,
      locale: question.locale,
      level: question.level,
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      source: "AI" as const,
      status: "PENDING" as const,
      model: question.model,
      batchId: question.batchId ?? null,
    })),
  });
}

export function updateQuestionContent(
  client: Client,
  organizationId: string,
  id: string,
  content: ChallengeQuestionContent,
): Promise<QuestionRow> {
  return client.challengeQuestion.update({
    where: { id, organizationId },
    data: content,
  });
}

export function updateQuestionStatus(
  client: Client,
  organizationId: string,
  id: string,
  status: ChallengeQuestionStatus,
): Promise<QuestionRow> {
  return client.challengeQuestion.update({
    where: { id, organizationId },
    data: { status },
  });
}

/** Approves every pending question of a level of a day; returns how many. */
export async function approvePendingQuestions(
  client: Client,
  organizationId: string,
  scope: {
    devotionalId: string;
    locale: string;
    level: ChallengeQuestionLevel;
  },
): Promise<number> {
  const { count } = await client.challengeQuestion.updateMany({
    where: { organizationId, status: "PENDING", ...scope },
    data: { status: "APPROVED" },
  });
  return count;
}

export interface QuestionCount {
  devotionalId: string;
  level: number;
  status: ChallengeQuestionStatus;
  count: number;
}

/** Questions per day, level and status, for the edition overview (one query). */
export async function countQuestions(
  organizationId: string,
  devotionalIds: readonly string[],
  locale: string,
): Promise<QuestionCount[]> {
  const groups = await db.challengeQuestion.groupBy({
    by: ["devotionalId", "level", "status"],
    where: { organizationId, locale, devotionalId: { in: [...devotionalIds] } },
    _count: { _all: true },
  });
  return groups.map((group) => ({
    devotionalId: group.devotionalId,
    level: group.level,
    status: group.status,
    count: group._count._all,
  }));
}

/** The approved questions of a day in one language: what a participant can be served. */
export function listApprovedQuestionRows(
  devotionalId: string,
  locale: string,
): Promise<QuestionRow[]> {
  return db.challengeQuestion.findMany({
    where: { devotionalId, locale, status: "APPROVED" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}

/** The languages in which a day already has questions from its author. */
export async function listAuthorLocales(
  client: Client,
  devotionalId: string,
): Promise<Set<string>> {
  const groups = await client.challengeQuestion.groupBy({
    by: ["locale"],
    where: { devotionalId, source: "AUTHOR" },
  });
  return new Set(groups.map((group) => group.locale));
}

export interface NewAuthorQuestion {
  locale: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string | null;
}

/** The author's quiz enters the bank approved, at the first level. */
export async function createAuthorQuestionRows(
  client: Client,
  organizationId: string,
  devotionalId: string,
  questions: readonly NewAuthorQuestion[],
): Promise<void> {
  if (questions.length === 0) return;
  await client.challengeQuestion.createMany({
    data: questions.map((question) => ({
      organizationId,
      devotionalId,
      locale: question.locale,
      level: 1,
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correctIndex,
      explanation: question.explanation ?? null,
      source: "AUTHOR" as const,
      status: "APPROVED" as const,
    })),
  });
}

/** The approved questions of these days served at least `minServed` times, with their hit counters. */
export function listServedQuestionRows(
  organizationId: string,
  devotionalIds: readonly string[],
  minServed: number,
): Promise<
  Pick<
    QuestionRow,
    "id" | "devotionalId" | "level" | "prompt" | "timesServed" | "timesCorrect"
  >[]
> {
  return db.challengeQuestion.findMany({
    where: {
      organizationId,
      devotionalId: { in: [...devotionalIds] },
      status: "APPROVED",
      timesServed: { gte: minServed },
    },
    select: {
      id: true,
      devotionalId: true,
      level: true,
      prompt: true,
      timesServed: true,
      timesCorrect: true,
    },
  });
}
