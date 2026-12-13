import type { QuizAttemptDto } from '@ancla/contracts';

/** The copy the quiz page's scripts write (`data-messages`). */
export interface QuizMessages {
  questionOf: string;
  questionMeta: string;
  nextQuestion: string;
  submit: string;
  submitting: string;
  start: string;
  resume: string;
  starting: string;
  leftWarning: string;
  loadError: string;
  sendError: string;
  unavailable: string;
  score: string;
  resultGood: string;
  resultDone: string;
  rightAnswers: string;
  rightAnswersOne: string;
  penalty: string;
  reviewWrong: string;
  reviewBlank: string;
}

export type OpenQuiz = Extract<QuizAttemptDto, { status: 'open' }>;
