import { z } from "zod";
import {
  DEVOTIONAL_QUIZ_EXPLANATION_MAX_LENGTH,
  DEVOTIONAL_QUIZ_OPTION_MAX_LENGTH,
  DEVOTIONAL_QUIZ_PROMPT_MAX_LENGTH,
} from "../challengeConstants";

/** Difficulty of a question: 1 literal, 2 comprehension, 3 application and inference (plan 1.14). */
export const CHALLENGE_QUESTION_LEVELS = [1, 2, 3] as const;
export const QUESTION_BANK_OPTIONS_MIN = 3;
export const QUESTION_BANK_OPTIONS_MAX = 4;
/** Questions the bank aims to hold (pending plus approved) per devotional and level. */
export const QUESTION_BANK_TARGET_PER_LEVEL = 25;
/** Approved questions a level needs for two people not to share more than 30% of their quiz. */
export const QUESTION_BANK_MIN_APPROVED_PER_LEVEL = 17;
/** Approved questions a level should reach, with margin over the minimum. */
export const QUESTION_BANK_RECOMMENDED_APPROVED_PER_LEVEL = 20;

export const CHALLENGE_QUESTION_SOURCES = ["AI", "AUTHOR"] as const;
export const CHALLENGE_QUESTION_STATUSES = [
  "PENDING",
  "APPROVED",
  "DISCARDED",
] as const;
export type ChallengeQuestionStatus =
  (typeof CHALLENGE_QUESTION_STATUSES)[number];

export const challengeQuestionLevel = z
  .number()
  .int()
  .min(CHALLENGE_QUESTION_LEVELS[0])
  .max(CHALLENGE_QUESTION_LEVELS[2]);
export type ChallengeQuestionLevel = z.infer<typeof challengeQuestionLevel>;

/**
 * What a question is made of, as the pastoral edits it and as the model must produce it. The
 * explanation is mandatory here (it cites the verse); an author question may lack it in the DB.
 */
export const challengeQuestionContent = z
  .strictObject({
    prompt: z.string().trim().min(1).max(DEVOTIONAL_QUIZ_PROMPT_MAX_LENGTH),
    options: z
      .array(z.string().trim().min(1).max(DEVOTIONAL_QUIZ_OPTION_MAX_LENGTH))
      .min(QUESTION_BANK_OPTIONS_MIN)
      .max(QUESTION_BANK_OPTIONS_MAX),
    correctIndex: z.number().int().min(0),
    explanation: z
      .string()
      .trim()
      .min(1)
      .max(DEVOTIONAL_QUIZ_EXPLANATION_MAX_LENGTH),
  })
  .refine((question) => question.correctIndex < question.options.length, {
    path: ["correctIndex"],
    message: "The correct answer must be one of the options",
  })
  .refine(
    (question) =>
      new Set(question.options.map((option) => option.toLowerCase())).size ===
      question.options.length,
    { path: ["options"], message: "The options must be different" },
  );
export type ChallengeQuestionContent = z.infer<typeof challengeQuestionContent>;

export const challengeQuestionDto = z.strictObject({
  id: z.uuid(),
  devotionalId: z.uuid(),
  locale: z.string(),
  level: challengeQuestionLevel,
  prompt: z.string(),
  options: z.array(z.string()),
  correctIndex: z.number().int(),
  explanation: z.string().nullable(),
  source: z.enum(CHALLENGE_QUESTION_SOURCES),
  status: z.enum(CHALLENGE_QUESTION_STATUSES),
  /** The model that wrote it; null for an author question. */
  model: z.string().nullable(),
  timesServed: z.number().int(),
  timesCorrect: z.number().int(),
  createdAt: z.iso.datetime({ offset: true }),
});
export type ChallengeQuestionDto = z.infer<typeof challengeQuestionDto>;

export const challengeQuestionLevelDto = z.strictObject({
  level: challengeQuestionLevel,
  approved: z.number().int(),
  pending: z.number().int(),
  discarded: z.number().int(),
  /** Fewer approved than the minimum: the repetition between people would pass 30%. */
  belowMinimum: z.boolean(),
  questions: z.array(challengeQuestionDto),
});
export type ChallengeQuestionLevelDto = z.infer<
  typeof challengeQuestionLevelDto
>;

/** `GET /challenges/devotionals/{id}/questions`: the bank of one day, grouped by level. */
export const challengeQuestionBankDto = z.strictObject({
  devotionalId: z.uuid(),
  locale: z.string(),
  /** The day has the texts the model reads (the devotional body); without them nothing is generated. */
  canGenerate: z.boolean(),
  /** Requests of an edition batch still running for this day. */
  pendingRequests: z.number().int(),
  levels: z.array(challengeQuestionLevelDto),
});
export type ChallengeQuestionBankDto = z.infer<typeof challengeQuestionBankDto>;

/** What one generation call kept and what it threw away, so the pastoral knows why. */
export const questionGenerationReportDto = z.strictObject({
  created: z.number().int(),
  duplicates: z.number().int(),
  outsidePassage: z.number().int(),
  invalid: z.number().int(),
  /** Levels whose request failed at the provider (the others were kept). */
  failedLevels: z.array(challengeQuestionLevel),
});
export type QuestionGenerationReportDto = z.infer<
  typeof questionGenerationReportDto
>;

export const generateQuestionsBody = z.strictObject({
  /** Levels to fill; every level when omitted. */
  levels: z.array(challengeQuestionLevel).min(1).max(3).optional(),
});
export type GenerateQuestionsBody = z.infer<typeof generateQuestionsBody>;

export const generateQuestionsResponse = z.strictObject({
  report: questionGenerationReportDto,
  bank: challengeQuestionBankDto,
});
export type GenerateQuestionsResponse = z.infer<
  typeof generateQuestionsResponse
>;

export const updateChallengeQuestionBody = challengeQuestionContent;
export type UpdateChallengeQuestionBody = z.infer<
  typeof updateChallengeQuestionBody
>;

export const setQuestionStatusBody = z.strictObject({
  status: z.enum(CHALLENGE_QUESTION_STATUSES),
});
export type SetQuestionStatusBody = z.infer<typeof setQuestionStatusBody>;

export const approveLevelBody = z.strictObject({
  level: challengeQuestionLevel,
});
export type ApproveLevelBody = z.infer<typeof approveLevelBody>;

export const approveLevelResponse = z.strictObject({
  approved: z.number().int(),
  bank: challengeQuestionBankDto,
});
export type ApproveLevelResponse = z.infer<typeof approveLevelResponse>;

/** Why a day was left out of an edition generation. */
export const QUESTION_SKIP_REASONS = [
  "no_text",
  "no_passage_text",
  "already_full",
  "in_progress",
] as const;

export const skippedQuestionDayDto = z.strictObject({
  devotionalId: z.uuid(),
  day: z.number().int().nullable(),
  title: z.string().nullable(),
  reason: z.enum(QUESTION_SKIP_REASONS),
});
export type SkippedQuestionDayDto = z.infer<typeof skippedQuestionDayDto>;

export const QUESTION_BATCH_STATUSES = [
  "SUBMITTED",
  "COMPLETED",
  "FAILED",
] as const;

export const questionBatchDto = z.strictObject({
  id: z.uuid(),
  model: z.string(),
  status: z.enum(QUESTION_BATCH_STATUSES),
  /** Requests sent (one per day and level) and how many already came back. */
  requests: z.number().int(),
  collected: z.number().int(),
  failed: z.number().int(),
  error: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});
export type QuestionBatchDto = z.infer<typeof questionBatchDto>;

export const editionDayQuestionsDto = z.strictObject({
  devotionalId: z.uuid(),
  day: z.number().int().nullable(),
  title: z.string().nullable(),
  /** Approved questions per level 1, 2 and 3. */
  approved: z.array(z.number().int()),
  pending: z.array(z.number().int()),
});
export type EditionDayQuestionsDto = z.infer<typeof editionDayQuestionsDto>;

/** `GET /challenges/editions/{id}/questions`: how far the bank of an edition is. */
export const editionQuestionsDto = z.strictObject({
  editionId: z.uuid(),
  days: z.array(editionDayQuestionsDto),
  batches: z.array(questionBatchDto),
});
export type EditionQuestionsDto = z.infer<typeof editionQuestionsDto>;

export const generateEditionQuestionsResponse = z.strictObject({
  /** The batch created; null when no day needed questions. */
  batch: questionBatchDto.nullable(),
  /** Requests queued (one per day and level). */
  requested: z.number().int(),
  skipped: z.array(skippedQuestionDayDto),
});
export type GenerateEditionQuestionsResponse = z.infer<
  typeof generateEditionQuestionsResponse
>;

export const collectQuestionsResponse = z.strictObject({
  /** Batches still running at the provider. */
  waiting: z.number().int(),
  /** Batches that finished in this call. */
  finished: z.number().int(),
  /** Questions stored as pending in this call. */
  created: z.number().int(),
  /** Why some batch could not be read this time (it stays waiting and is tried again). */
  errors: z.array(z.string()),
});
export type CollectQuestionsResponse = z.infer<typeof collectQuestionsResponse>;

/** Longest church guide for the AI questions: room for a few paragraphs and examples. */
export const QUESTION_GUIDE_MAX_LENGTH = 4000;

/** The church's own guide for the AI-written questions, added to the fixed rules. */
export const questionGuideDto = z.object({ guide: z.string() });
export type QuestionGuideDto = z.infer<typeof questionGuideDto>;

export const questionGuideBody = z.strictObject({
  guide: z.string().trim().max(QUESTION_GUIDE_MAX_LENGTH),
});
export type QuestionGuideBody = z.infer<typeof questionGuideBody>;
