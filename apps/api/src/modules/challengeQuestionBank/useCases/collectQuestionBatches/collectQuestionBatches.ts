import { AUDIT_ACTIONS, type CollectQuestionsResponse } from "@ancla/contracts";
import { db } from "@ancla/db";
import { type AuditSource, writeAudit } from "../../../../core/audit";
import {
  type BatchRow,
  failPendingRequests,
  listSubmittedBatchRows,
  settleBatch,
} from "../../data";
import {
  type BatchAnswer,
  getQuestionGenerator,
  type QuestionGenerator,
  type TokenUsage,
} from "../../lib";
import { storeQuestionAnswer } from "../storeQuestionAnswer";

interface Scope {
  /** One church; every church when omitted (the cron job). */
  organizationId?: string;
  editionId?: string;
}

interface Deps {
  generator?: QuestionGenerator;
}

/** The tokens a batch used, written in the audit so the real cost can be measured (runbook). */
function sumTokenUsage(answers: readonly BatchAnswer[]): TokenUsage {
  return answers.reduce<TokenUsage>(
    (total, answer) => ({
      inputTokens: total.inputTokens + (answer.usage?.inputTokens ?? 0),
      outputTokens: total.outputTokens + (answer.usage?.outputTokens ?? 0),
    }),
    { inputTokens: 0, outputTokens: 0 },
  );
}

type BatchOutcome = "waiting" | "finished";

async function collectOne(
  generator: QuestionGenerator,
  batch: BatchRow,
  auditFor: (organizationId: string) => AuditSource,
): Promise<{ outcome: BatchOutcome; created: number }> {
  const state = await generator.pollBatch(batch.providerBatchId);
  if (state.status === "in_progress") return { outcome: "waiting", created: 0 };
  if (state.status === "failed") {
    await db.$transaction(async (tx) => {
      await failPendingRequests(tx, batch.id, state.reason);
      await settleBatch(tx, batch.id, {
        status: "FAILED",
        error: state.reason,
      });
    });
    return { outcome: "finished", created: 0 };
  }
  const waiting = batch.requests.filter(
    (request) => request.status === "PENDING",
  );
  const answers = await generator.collectBatch(
    batch.providerBatchId,
    waiting.map((request) => ({
      customId: request.customId,
      count: request.count,
    })),
  );
  let created = 0;
  for (const request of waiting) {
    const answer = answers.find(
      (candidate) => candidate.customId === request.customId,
    );
    created += await storeQuestionAnswer(
      batch,
      request,
      answer ?? {
        customId: request.customId,
        questions: null,
        error: "no answer",
      },
    );
  }
  const usage = sumTokenUsage(answers);
  await db.$transaction(async (tx) => {
    await settleBatch(tx, batch.id, { status: "COMPLETED" });
    await writeAudit(tx, auditFor(batch.organizationId), {
      action: AUDIT_ACTIONS.challengeQuestion.batchCollected,
      entity: { type: "challengeQuestionBatch", id: batch.id },
      after: { requests: waiting.length, created, ...usage },
    });
  });
  return { outcome: "finished", created };
}

/**
 * Looks at the batches still waiting and stores the answers of the ones that finished as PENDING
 * questions. Safe to call any time and as often as wanted: a batch still running is left alone, a
 * request already collected is never read twice, and a batch that cannot be read right now stays
 * waiting for the next call. Called from the CRM ("Actualizar") and from the daily cron.
 */
export async function collectQuestionBatches(
  scope: Scope,
  auditFor: (organizationId: string) => AuditSource,
  deps: Deps = {},
): Promise<CollectQuestionsResponse> {
  const result: CollectQuestionsResponse = {
    waiting: 0,
    finished: 0,
    created: 0,
    errors: [],
  };
  const batches = await listSubmittedBatchRows(scope);
  // Nothing waiting means nothing to read: the cron must not fail where no key is set up.
  if (batches.length === 0) return result;
  const generator = deps.generator ?? getQuestionGenerator();
  for (const batch of batches) {
    try {
      const { outcome, created } = await collectOne(generator, batch, auditFor);
      result[outcome] += 1;
      result.created += created;
    } catch (error) {
      result.waiting += 1;
      result.errors.push(
        error instanceof Error ? error.message : String(error),
      );
    }
  }
  return result;
}
