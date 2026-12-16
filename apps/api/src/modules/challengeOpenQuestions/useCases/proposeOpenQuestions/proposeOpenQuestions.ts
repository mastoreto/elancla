import { formatPassageIn } from "@ancla/content";
import {
  AUDIT_ACTIONS,
  type ProposeOpenQuestionsBody,
  type ProposeOpenQuestionsResponse,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { passageText } from "../../../bible";
import {
  findQuestionGuide,
  loadQuestionDay,
  normalizePrompt,
  PassageTextMissingError,
  QuestionContextMissingError,
} from "../../../challengeQuestionBank";
import { createOpenQuestionRows, listOpenQuestionRows } from "../../data";
import { getOpenAnswerAi, type OpenAnswerAi } from "../../lib";
import { listOpenQuestions } from "../listOpenQuestions";

interface Deps {
  ai?: OpenAnswerAi;
}

/**
 * Asks the AI for open questions with their reference answers from the day's passage and
 * devotional. They are stored PENDING: the pastoral reads, edits and approves them, like the bank.
 */
export async function proposeOpenQuestions(
  ctx: AuthenticatedContext,
  devotionalId: string,
  body: ProposeOpenQuestionsBody,
  deps: Deps = {},
): Promise<ProposeOpenQuestionsResponse> {
  const ai = deps.ai ?? getOpenAnswerAi();
  const { organizationId } = ctx;
  const day = await loadQuestionDay(organizationId, devotionalId);
  const { context } = day;
  if (!context) throw new QuestionContextMissingError();
  const bibleText = await passageText(context.passage);
  if (bibleText === "") throw new PassageTextMissingError();

  const [rows, guide] = await Promise.all([
    listOpenQuestionRows(organizationId, devotionalId, day.locale),
    findQuestionGuide(organizationId),
  ]);
  const proposals = await ai.propose({
    locale: day.locale,
    count: body.count,
    passageReference: formatPassageIn(context.passage, context.locale),
    passageText: bibleText,
    devotionalTitle: context.title,
    devotionalText: context.text,
    existingPrompts: rows.map((row) => row.prompt),
    guide,
  });
  const taken = new Set(rows.map((row) => normalizePrompt(row.prompt)));
  const fresh = proposals.filter((proposal) => {
    const key = normalizePrompt(proposal.prompt);
    if (taken.has(key)) return false;
    taken.add(key);
    return true;
  });
  await withTransaction(db, async (tx) => {
    await createOpenQuestionRows(
      tx,
      organizationId,
      fresh.map((proposal) => ({
        ...proposal,
        devotionalId,
        locale: day.locale,
        source: "AI",
        status: "PENDING",
        model: ai.model,
      })),
    );
    await writeAudit(tx, auditSourceFrom(ctx, organizationId), {
      action: AUDIT_ACTIONS.challengeOpenQuestion.proposed,
      entity: { type: "challengeDevotional", id: devotionalId },
      after: { requested: body.count, created: fresh.length },
      metadata: { model: ai.model },
    });
  });
  return {
    created: fresh.length,
    list: await listOpenQuestions(organizationId, devotionalId),
  };
}
