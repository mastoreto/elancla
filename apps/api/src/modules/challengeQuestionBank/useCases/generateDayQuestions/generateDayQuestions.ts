import {
  AUDIT_ACTIONS,
  type GenerateQuestionsBody,
  type GenerateQuestionsResponse,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { passageRange, questionPassageText } from "../../../bible";
import {
  createQuestionRows,
  findQuestionGuide,
  listQuestionRows,
} from "../../data";
import {
  PassageTextMissingError,
  planLevelJobs,
  QuestionContextMissingError,
  screenLevelAnswers,
} from "../../domain";
import { getQuestionGenerator, type QuestionGenerator } from "../../lib";
import { buildQuestionBank } from "../buildQuestionBank";
import { buildQuestionRequest } from "../buildQuestionRequest";
import { loadQuestionDay } from "../loadQuestionDay";

interface Deps {
  generator?: QuestionGenerator;
}

/**
 * Writes the questions of a day now: for each level, as many as it needs to reach 25 between
 * pending and approved (all 25 on an empty level, only what is missing otherwise). Every answer is
 * screened (valid, no duplicates, no verse outside the passage) and stored as PENDING. A level
 * whose call fails is reported and the others are kept; if all fail, the error reaches the caller.
 */
export async function generateDayQuestions(
  ctx: AuthenticatedContext,
  devotionalId: string,
  body: GenerateQuestionsBody,
  deps: Deps = {},
): Promise<GenerateQuestionsResponse> {
  const generator = deps.generator ?? getQuestionGenerator();
  const { organizationId } = ctx;
  const day = await loadQuestionDay(organizationId, devotionalId);
  const { context } = day;
  if (!context) throw new QuestionContextMissingError();
  const bible = await questionPassageText(context.passage);
  if (bible.text === "") throw new PassageTextMissingError();

  const [rows, guide] = await Promise.all([
    listQuestionRows(organizationId, devotionalId, day.locale),
    findQuestionGuide(organizationId),
  ]);
  const existingPrompts = rows.map((row) => row.prompt);
  const jobs = planLevelJobs(rows, body.levels);
  const answers = await Promise.allSettled(
    jobs.map((job) =>
      generator.generateLevel(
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
      ),
    ),
  );
  if (answers.length > 0 && answers.every((a) => a.status === "rejected")) {
    throw (answers[0] as PromiseRejectedResult).reason;
  }
  const { accepted, report } = screenLevelAnswers({
    jobs,
    answers,
    range: passageRange(context.passage),
    existingPrompts,
  });
  const created = accepted.length;
  await withTransaction(db, async (tx) => {
    await createQuestionRows(
      tx,
      organizationId,
      accepted.map((question) => ({
        ...question,
        devotionalId,
        locale: day.locale,
        model: generator.model,
      })),
    );
    await writeAudit(tx, auditSourceFrom(ctx, organizationId), {
      action: AUDIT_ACTIONS.challengeQuestion.generated,
      entity: { type: "challengeDevotional", id: devotionalId },
      after: { ...report, created },
      metadata: { model: generator.model },
    });
  });
  return {
    report: { ...report, created },
    bank: await buildQuestionBank(organizationId, day),
  };
}
