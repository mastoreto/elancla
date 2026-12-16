import { formatPassageIn } from "@ancla/content";
import type { ChallengeQuestionLevel } from "@ancla/contracts";
import {
  type DevotionalContext,
  type QuestionRequest,
  questionRequestId,
} from "../../domain";

/** The prompts shown to the model so it does not repeat itself; the newest are the likeliest to matter. */
const MAX_PROMPTS_TO_AVOID = 100;

interface RequestInput {
  devotionalId: string;
  context: DevotionalContext;
  /** The passage, already loaded, and the name of its version. */
  passageText: string;
  passageVersion: string;
  level: ChallengeQuestionLevel;
  count: number;
  existingPrompts: readonly string[];
  guide: string;
}

/** The request that asks a generator for `count` questions of a level of a day. */
export function buildQuestionRequest({
  devotionalId,
  context,
  passageText,
  passageVersion,
  level,
  count,
  existingPrompts,
  guide,
}: RequestInput): QuestionRequest {
  return {
    customId: questionRequestId(devotionalId, level),
    devotionalId,
    locale: context.locale,
    level,
    count,
    passageReference: formatPassageIn(context.passage, context.locale),
    passageText,
    passageVersion,
    devotionalTitle: context.title,
    devotionalText: context.text,
    existingPrompts: existingPrompts.slice(-MAX_PROMPTS_TO_AVOID),
    guide,
  };
}
