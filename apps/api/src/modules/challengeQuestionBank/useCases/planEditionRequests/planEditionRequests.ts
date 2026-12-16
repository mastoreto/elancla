import type { SkippedQuestionDayDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { questionPassageText } from "../../../bible";
import { listDevotionalRows } from "../../../challenges";
import { listCurrentRevisionRows } from "../../../editorial";
import { findQuestionGuide, listInFlightRequests } from "../../data";
import {
  currentSnapshot,
  type DevotionalContext,
  devotionalContextFromSnapshot,
  type LevelJob,
  planLevelJobs,
  type QuestionRequest,
} from "../../domain";
import { buildQuestionRequest } from "../buildQuestionRequest";

export interface EditionPlan {
  requests: QuestionRequest[];
  skipped: SkippedQuestionDayDto[];
}

interface DayFacts {
  day: number | null;
  title: string | null;
}

/** What the CRM lists of a skipped day, read from its snapshot even when it has no usable text. */
function factsOf(snapshot: unknown, locale: string): DayFacts {
  const draft = snapshot as
    | {
        day?: number;
        translations?: Record<string, { title?: string }>;
      }
    | null
    | undefined;
  return {
    day: draft?.day ?? null,
    title: draft?.translations?.[locale]?.title ?? null,
  };
}

interface DayInput {
  devotionalId: string;
  context: DevotionalContext;
  jobs: LevelJob[];
  existingPrompts: string[];
  guide: string;
}

/** The requests of one day, or why it is left out. */
async function planDay({
  devotionalId,
  context,
  jobs,
  existingPrompts,
  guide,
}: DayInput) {
  const bible = await questionPassageText(context.passage);
  if (bible.text === "")
    return { requests: [], reason: "no_passage_text" as const };
  const requests = jobs.map((job) =>
    buildQuestionRequest({
      devotionalId,
      context,
      passageText: bible.text,
      passageVersion: bible.versionName,
      level: job.level,
      count: job.count,
      existingPrompts,
      guide,
    }),
  );
  return { requests, reason: null };
}

/**
 * What an edition still needs: a request per level for each day that lacks questions. A day
 * without text, without its passage in the Bible table, already full or already waiting in a
 * running batch is left out and listed with the reason.
 */
export async function planEditionRequests(
  organizationId: string,
  editionId: string,
  locale: string,
): Promise<EditionPlan> {
  const [rows, revisions] = await Promise.all([
    listDevotionalRows(organizationId, editionId),
    listCurrentRevisionRows(organizationId, "CHALLENGE_DEVOTIONAL"),
  ]);
  const ids = rows.map((row) => row.id);
  const [questions, inFlight, guide] = await Promise.all([
    db.challengeQuestion.findMany({
      where: { organizationId, devotionalId: { in: ids }, locale },
      select: { devotionalId: true, level: true, status: true, prompt: true },
    }),
    listInFlightRequests(organizationId, ids),
    findQuestionGuide(organizationId),
  ]);
  const plan: EditionPlan = { requests: [], skipped: [] };
  for (const { id } of rows) {
    const snapshot = currentSnapshot(revisions, id);
    const facts = factsOf(snapshot, locale);
    const context = devotionalContextFromSnapshot(snapshot, locale);
    if (!context) {
      plan.skipped.push({ devotionalId: id, ...facts, reason: "no_text" });
      continue;
    }
    const own = questions.filter((question) => question.devotionalId === id);
    const needed = planLevelJobs(own);
    const waiting = (job: LevelJob) =>
      inFlight.some(
        (req) => req.devotionalId === id && req.level === job.level,
      );
    const jobs = needed.filter((job) => !waiting(job));
    if (jobs.length === 0) {
      const reason = needed.length > 0 ? "in_progress" : "already_full";
      plan.skipped.push({ devotionalId: id, ...facts, reason });
      continue;
    }
    const day = await planDay({
      devotionalId: id,
      context,
      jobs,
      existingPrompts: own.map((question) => question.prompt),
      guide,
    });
    if (day.reason)
      plan.skipped.push({ devotionalId: id, ...facts, reason: day.reason });
    plan.requests.push(...day.requests);
  }
  return plan;
}
