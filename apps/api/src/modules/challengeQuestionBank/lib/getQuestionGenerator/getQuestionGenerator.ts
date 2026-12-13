import OpenAI from "openai";
import { type ApiEnv, getApiEnv } from "../../../../core/env";
import { QuestionGeneratorNotConfiguredError } from "../../domain";
import { createFakeQuestionGenerator } from "../fakeQuestionGenerator";
import {
  createOpenAiBatchApi,
  createOpenAiQuestionGenerator,
} from "../openAiQuestionGenerator";
import type { QuestionGenerator } from "../questionGenerator";

/** A live call writes up to 25 questions with reasoning: give it room before giving up. */
const REQUEST_TIMEOUT_MS = 10 * 60 * 1000;
const MAX_RETRIES = 2;

type GeneratorEnv = Pick<
  ApiEnv,
  "QUESTION_GENERATOR" | "OPENAI_API_KEY" | "OPENAI_QUESTION_MODEL"
>;

/**
 * The generator this server is set up for: the fake one when `QUESTION_GENERATOR=fake` (tests, CI,
 * e2e), OpenAI otherwise. Without an OpenAI key it fails with a typed error the CRM can explain.
 */
export function getQuestionGenerator(
  env: GeneratorEnv = getApiEnv(),
): QuestionGenerator {
  if (env.QUESTION_GENERATOR === "fake") return createFakeQuestionGenerator();
  if (!env.OPENAI_API_KEY) throw new QuestionGeneratorNotConfiguredError();
  const client = new OpenAI({
    apiKey: env.OPENAI_API_KEY,
    timeout: REQUEST_TIMEOUT_MS,
    maxRetries: MAX_RETRIES,
  });
  return createOpenAiQuestionGenerator(
    createOpenAiBatchApi(client),
    env.OPENAI_QUESTION_MODEL,
  );
}
