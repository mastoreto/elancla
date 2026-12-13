import {
  AUDIT_ACTIONS,
  type GenerateEditionQuestionsResponse,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { findEditionRow } from "../../../challenges";
import { createBatchRow } from "../../data";
import { getQuestionGenerator, type QuestionGenerator } from "../../lib";
import { toQuestionBatchDto } from "../../mappers";
import { findDefaultLocale } from "../findDefaultLocale";
import { planEditionRequests } from "../planEditionRequests";

interface Deps {
  generator?: QuestionGenerator;
}

/**
 * Queues the bank of a whole edition as one batch: a request per level for each day that still
 * lacks questions. Days that cannot be asked about are listed with the reason, so the pastoral
 * knows what is left. The answers arrive within 24 hours (see `collectQuestionBatches`). Audited.
 */
export async function enqueueEditionQuestions(
  ctx: AuthenticatedContext,
  editionId: string,
  deps: Deps = {},
): Promise<GenerateEditionQuestionsResponse> {
  const generator = deps.generator ?? getQuestionGenerator();
  const { organizationId } = ctx;
  if (!(await findEditionRow(db, organizationId, editionId))) {
    throw new NotFoundError("The edition was not found");
  }
  const locale = await findDefaultLocale(organizationId);
  const { requests, skipped } = await planEditionRequests(
    organizationId,
    editionId,
    locale,
  );
  if (requests.length === 0) return { batch: null, requested: 0, skipped };

  const providerBatchId = await generator.submitBatch(requests);
  const batch = await withTransaction(db, async (tx) => {
    const created = await createBatchRow(tx, {
      organizationId,
      editionId,
      providerBatchId,
      model: generator.model,
      requests: requests.map(
        ({ customId, devotionalId, locale, level, count }) => ({
          customId,
          devotionalId,
          locale,
          level,
          count,
        }),
      ),
    });
    await writeAudit(tx, auditSourceFrom(ctx, organizationId), {
      action: AUDIT_ACTIONS.challengeQuestion.batchSubmitted,
      entity: { type: "challengeEdition", id: editionId },
      after: {
        batchId: created.id,
        requests: requests.length,
        skipped: skipped.length,
      },
      metadata: { model: generator.model },
    });
    return created;
  });
  return {
    batch: toQuestionBatchDto(batch),
    requested: requests.length,
    skipped,
  };
}
