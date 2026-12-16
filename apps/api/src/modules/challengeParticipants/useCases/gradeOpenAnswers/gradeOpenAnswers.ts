import {
  OPEN_ANSWER_POINTS_BY_VERDICT,
  type OpenVerdict,
} from "@ancla/contracts";
import {
  getOpenAnswerAi,
  type OpenAnswerAi,
  prescreenOpenAnswer,
} from "../../../challengeOpenQuestions";
import {
  type OpenOutcome,
  prescreenFeedback,
  type StoredQuizQuestion,
} from "../../domain";

/** A written answer with how it was graded and by whom, ready to be stored with the attempt. */
export interface GradedOpenAnswer extends OpenOutcome {
  questionId: string;
  /** The model that graded it; null when the prescreen or nobody did. */
  model: string | null;
}

/** The AI of this server, or `null` when none is set up: the answers then wait for the pastoral. */
function tryGetAi(): OpenAnswerAi | null {
  try {
    return getOpenAnswerAi();
  } catch {
    return null;
  }
}

async function gradeOne(input: {
  question: StoredQuizQuestion;
  index: number;
  text: string;
  locale: string;
  ai: OpenAnswerAi | null;
}): Promise<GradedOpenAnswer> {
  const { question, index, locale, ai } = input;
  const base = { index, questionId: question.id ?? "", text: input.text };
  const screened = prescreenOpenAnswer(input.text);
  if (!screened.worthGrading) {
    return {
      ...base,
      verdict: "OFF",
      points: OPEN_ANSWER_POINTS_BY_VERDICT.OFF,
      feedback: prescreenFeedback(
        locale,
        screened.reason === "noise" ? "noise" : "too_short",
      ),
      model: null,
    };
  }
  const pending: GradedOpenAnswer = {
    ...base,
    text: screened.text,
    verdict: null,
    points: 0,
    feedback: null,
    model: null,
  };
  if (!ai) return pending;
  try {
    const grade = await ai.grade({
      locale,
      prompt: question.prompt,
      reference: question.reference ?? "",
      answer: screened.text,
    });
    const verdict: OpenVerdict = grade.verdict;
    return {
      ...pending,
      verdict,
      points: OPEN_ANSWER_POINTS_BY_VERDICT[verdict],
      feedback: grade.feedback,
      model: ai.model,
    };
  } catch {
    // The model could not answer (down, slow, refused): the pastoral decides, the participant is not penalized.
    return pending;
  }
}

/**
 * Grades the written answers of an attempt on the server (plan 1.16): blank answers score nothing
 * and are not stored, very short or noisy ones are worth 0 without asking the model, the rest is
 * graded by the AI against the pastoral reference. A grader that fails leaves the answer waiting
 * for the pastoral (`verdict` null, 0 points meanwhile).
 */
export async function gradeOpenAnswers(input: {
  questions: readonly StoredQuizQuestion[];
  openAnswers: readonly (string | null)[] | undefined;
  locale: string;
  ai?: OpenAnswerAi | null;
}): Promise<GradedOpenAnswer[]> {
  const openIndexes = input.questions.flatMap((question, index) =>
    question.kind === "open" && (input.openAnswers?.[index] ?? "").trim() !== ""
      ? [index]
      : [],
  );
  if (openIndexes.length === 0) return [];
  const ai = input.ai === undefined ? tryGetAi() : input.ai;
  return Promise.all(
    openIndexes.map((index) =>
      gradeOne({
        question: input.questions[index] as StoredQuizQuestion,
        index,
        text: input.openAnswers?.[index] ?? "",
        locale: input.locale,
        ai,
      }),
    ),
  );
}
