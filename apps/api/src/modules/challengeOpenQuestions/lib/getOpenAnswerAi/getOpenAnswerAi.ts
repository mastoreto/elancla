import OpenAI from "openai";
import { type ApiEnv, getApiEnv } from "../../../../core/env";
import { QuestionGeneratorNotConfiguredError } from "../../../challengeQuestionBank";
import { createFakeOpenAnswerAi } from "../fakeOpenAnswerAi";
import { createOpenAiOpenAnswerAi } from "../openAiOpenAnswerAi";
import type { OpenAnswerAi } from "../openAnswerAi";

/** Grading happens while a participant waits: give up soon and leave the answer to the pastoral. */
const REQUEST_TIMEOUT_MS = 45 * 1000;
const MAX_RETRIES = 1;

type AiEnv = Pick<
  ApiEnv,
  "QUESTION_GENERATOR" | "OPENAI_API_KEY" | "OPENAI_QUESTION_MODEL"
>;

/**
 * The model this server is set up for: the fake one when `QUESTION_GENERATOR=fake` (tests, CI,
 * e2e), OpenAI otherwise. Without an OpenAI key it fails with the typed error the CRM explains.
 */
export function getOpenAnswerAi(env: AiEnv = getApiEnv()): OpenAnswerAi {
  if (env.QUESTION_GENERATOR === "fake") return createFakeOpenAnswerAi();
  if (!env.OPENAI_API_KEY) throw new QuestionGeneratorNotConfiguredError();
  const client = new OpenAI({
    apiKey: env.OPENAI_API_KEY,
    timeout: REQUEST_TIMEOUT_MS,
    maxRetries: MAX_RETRIES,
  });
  return createOpenAiOpenAnswerAi(
    { createResponse: (body) => client.responses.create(body) },
    env.OPENAI_QUESTION_MODEL,
  );
}
