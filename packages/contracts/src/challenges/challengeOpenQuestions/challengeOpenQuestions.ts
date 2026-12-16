import { z } from "zod";
import {
  CHALLENGE_QUESTION_SOURCES,
  CHALLENGE_QUESTION_STATUSES,
} from "../challengeQuestionBank";

/*
 * Open questions (plan 1.16): a written answer graded by the server against the pastoral
 * reference. What a participant sees lives in `quizAttemptDto`; this is what the CRM works with.
 * The reference answer only appears in the CRM contracts, never in a participant's.
 */

/** Open questions only reach the participants of this adaptive level. */
export const OPEN_QUESTION_LEVEL = 3;
/** At most one open question per quiz: it takes the place of the hardest multiple-choice one. */
export const OPEN_QUESTIONS_PER_ATTEMPT = 1;
/** The verdicts of an open answer, best first. */
export const OPEN_VERDICTS = ["ALIGNED", "PARTIAL", "OFF"] as const;
export type OpenVerdict = (typeof OPEN_VERDICTS)[number];
/** What each verdict is worth, in real points. */
export const OPEN_ANSWER_POINTS_BY_VERDICT = {
  ALIGNED: 20,
  PARTIAL: 10,
  OFF: 0,
} as const satisfies Record<OpenVerdict, number>;
/** The most a written answer can be worth. */
export const OPEN_ANSWER_MAX_POINTS = OPEN_ANSWER_POINTS_BY_VERDICT.ALIGNED;

export const OPEN_QUESTION_PROMPT_MAX_LENGTH = 300;
export const OPEN_QUESTION_REFERENCE_MAX_LENGTH = 1500;
export const OPEN_ANSWER_MAX_LENGTH = 1000;
/** Below this many letters an answer is worth 0 without asking the model. */
export const OPEN_ANSWER_MIN_LENGTH = 12;
/** Below this many words an answer is worth 0 without asking the model. */
export const OPEN_ANSWER_MIN_WORDS = 3;
export const OPEN_FEEDBACK_MAX_LENGTH = 400;
/** The most questions the AI proposes in one call. */
export const OPEN_QUESTION_PROPOSE_MAX = 3;

export const openQuestionContent = z.strictObject({
  prompt: z.string().trim().min(1).max(OPEN_QUESTION_PROMPT_MAX_LENGTH),
  reference: z.string().trim().min(1).max(OPEN_QUESTION_REFERENCE_MAX_LENGTH),
});
export type OpenQuestionContent = z.infer<typeof openQuestionContent>;

export const openQuestionDto = z.strictObject({
  id: z.uuid(),
  devotionalId: z.uuid(),
  locale: z.string(),
  prompt: z.string(),
  /** The pastoral answer the AI grades against; CRM only. */
  reference: z.string(),
  source: z.enum(CHALLENGE_QUESTION_SOURCES),
  status: z.enum(CHALLENGE_QUESTION_STATUSES),
  model: z.string().nullable(),
  timesServed: z.number().int(),
  createdAt: z.iso.datetime({ offset: true }),
});
export type OpenQuestionDto = z.infer<typeof openQuestionDto>;

/** `GET /challenges/devotionals/{id}/open-questions`. */
export const openQuestionListDto = z.strictObject({
  devotionalId: z.uuid(),
  locale: z.string(),
  /** The day has the texts the model reads; without them nothing is proposed. */
  canPropose: z.boolean(),
  questions: z.array(openQuestionDto),
});
export type OpenQuestionListDto = z.infer<typeof openQuestionListDto>;

export const createOpenQuestionBody = openQuestionContent;
export type CreateOpenQuestionBody = z.infer<typeof createOpenQuestionBody>;
export const updateOpenQuestionBody = openQuestionContent;
export type UpdateOpenQuestionBody = z.infer<typeof updateOpenQuestionBody>;

export const setOpenQuestionStatusBody = z.strictObject({
  status: z.enum(CHALLENGE_QUESTION_STATUSES),
});
export type SetOpenQuestionStatusBody = z.infer<
  typeof setOpenQuestionStatusBody
>;

export const proposeOpenQuestionsBody = z.strictObject({
  count: z.number().int().min(1).max(OPEN_QUESTION_PROPOSE_MAX).default(1),
});
export type ProposeOpenQuestionsBody = z.infer<typeof proposeOpenQuestionsBody>;

export const proposeOpenQuestionsResponse = z.strictObject({
  created: z.number().int(),
  list: openQuestionListDto,
});
export type ProposeOpenQuestionsResponse = z.infer<
  typeof proposeOpenQuestionsResponse
>;

/** `GET/PUT /challenges/open-questions/settings`: the switch that serves open questions. */
export const openQuestionsSettingsDto = z.strictObject({
  enabled: z.boolean(),
});
export type OpenQuestionsSettingsDto = z.infer<typeof openQuestionsSettingsDto>;
export const openQuestionsSettingsBody = openQuestionsSettingsDto;
export type OpenQuestionsSettingsBody = OpenQuestionsSettingsDto;

/** A written answer as the pastoral reviews it. */
export const openAnswerDto = z.strictObject({
  id: z.uuid(),
  attemptId: z.uuid(),
  devotionalId: z.uuid(),
  day: z.number().int().nullable(),
  /** Who wrote it: the name, else the email, else null (anonymous). */
  participantLabel: z.string().nullable(),
  prompt: z.string(),
  reference: z.string(),
  text: z.string(),
  /** Null: the grader could not answer and the pastoral has to decide. */
  verdict: z.enum(OPEN_VERDICTS).nullable(),
  points: z.number().int().min(0),
  feedback: z.string().nullable(),
  model: z.string().nullable(),
  reviewed: z.boolean(),
  submittedAt: z.iso.datetime({ offset: true }),
});
export type OpenAnswerDto = z.infer<typeof openAnswerDto>;

export const openAnswersQuery = z.object({
  /** Only the answers still waiting for the pastoral (no verdict). */
  pending: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

export const openAnswersDto = z.strictObject({
  editionId: z.uuid(),
  answers: z.array(openAnswerDto),
});
export type OpenAnswersDto = z.infer<typeof openAnswersDto>;

export const reviewOpenAnswerBody = z.strictObject({
  verdict: z.enum(OPEN_VERDICTS),
});
export type ReviewOpenAnswerBody = z.infer<typeof reviewOpenAnswerBody>;
