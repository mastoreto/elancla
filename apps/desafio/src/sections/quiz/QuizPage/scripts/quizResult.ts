import type { QuizResultDto, QuizResultQuestionDto } from '@ancla/contracts';
import {
  halvePoints,
  QUIZ_POINTS,
} from '@ancla/contracts/challenges/challengeScore';
import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { fillTemplate } from 'src/utils/fillTemplate';
import { pluralize } from 'src/utils/pluralize';
import type { QuizMessages } from '../types';

interface ResultOptions {
  messages: QuizMessages;
  locale: string;
  /** An article's quiz also counts its reading (`data-reading-points`). */
  readingPoints: number;
  /** The time ran out and the answers were sent by themselves. */
  timeUp: boolean;
}

const isOpen = (question: QuizResultQuestionDto): boolean =>
  question.kind === 'open';

const isRight = (question: QuizResultQuestionDto): boolean =>
  isOpen(question)
    ? question.open?.verdict === 'ALIGNED'
    : question.answer === question.correctIndex;

/** What a question gave: a written answer by its own grade, a pick by its worth when right. */
const pointsOf = (question: QuizResultQuestionDto): number =>
  isOpen(question)
    ? (question.open?.pointsEarned ?? 0)
    : isRight(question)
      ? question.points
      : 0;

/** The written answer, the verdict with its points and the feedback of the grader (never a dry "wrong"). */
function openReviewText(
  question: QuizResultQuestionDto,
  messages: QuizMessages,
  points: (value: number) => string
): string {
  const open = question.open;
  if (!open || open.text === '') return messages.reviewOpenBlank;
  const written = fillTemplate(messages.reviewOpen, { answer: open.text });
  if (open.verdict === null) return `${written}\n${messages.reviewOpenPending}`;
  const verdict = {
    ALIGNED: messages.openVerdictAligned,
    PARTIAL: messages.openVerdictPartial,
    OFF: messages.openVerdictOff,
  }[open.verdict];
  return `${written}\n${fillTemplate(verdict, { points: points(open.pointsEarned) })}`;
}

function reviewText(
  question: QuizResultQuestionDto,
  messages: QuizMessages,
  points: (value: number) => string
): string {
  if (isOpen(question)) return openReviewText(question, messages, points);
  const answer = question.options[question.correctIndex] ?? '';
  if (question.answer === null)
    return fillTemplate(messages.reviewBlank, { answer });
  const chosen = question.options[question.answer] ?? '';
  if (isRight(question)) return chosen;
  return fillTemplate(messages.reviewWrong, { chosen, answer });
}

function reviewItem(
  root: HTMLElement,
  question: QuizResultQuestionDto,
  messages: QuizMessages,
  points: (value: number) => string
): HTMLElement | null {
  const template = root.querySelector<HTMLTemplateElement>(
    '[data-quiz-review-item]'
  );
  const item = template?.content.firstElementChild?.cloneNode(true);
  if (!(item instanceof HTMLElement)) return null;
  item.dataset.correct = String(isRight(question));
  const set = (selector: string, text: string): void => {
    const element = item.querySelector<HTMLElement>(selector);
    if (element) element.textContent = text;
  };
  set('[data-review-question]', question.prompt);
  set('[data-review-answer]', reviewText(question, messages, points));
  // The feedback of the grader takes the place of the explanation of an open question.
  const feedback = question.open?.feedback;
  set('[data-review-explanation]', feedback ?? question.explanation ?? '');
  return item;
}

/** The graded quiz as the server returned it: its points, the penalty and every right answer. */
export function renderQuizResult(
  root: HTMLElement,
  result: QuizResultDto,
  { messages, locale, readingPoints, timeUp }: ResultOptions
): void {
  const set = (selector: string, text: string): void => {
    const element = root.querySelector<HTMLElement>(selector);
    if (element) element.textContent = text;
  };
  const points = (value: number): string => formatPoints(value, locale);
  const right = result.correctCount;
  const answered = result.questions.some((question) =>
    isOpen(question)
      ? (question.open?.text ?? '') !== ''
      : question.answer !== null
  );
  const hits = result.questions.reduce(
    (sum, question) => sum + pointsOf(question),
    0
  );

  set(
    '[data-result-title]',
    right * 2 >= result.total ? messages.resultGood : messages.resultDone
  );
  set(
    '[data-quiz-score]',
    fillTemplate(messages.score, { right, total: result.total })
  );
  set('[data-points-answered]', `+${points(answered ? QUIZ_POINTS : 0)}`);
  set(
    '[data-points-correct-label]',
    fillTemplate(
      pluralize(locale, right, {
        one: messages.rightAnswersOne,
        other: messages.rightAnswers,
      }),
      { count: right }
    )
  );
  set('[data-points-correct]', `+${points(hits)}`);
  // The penalty that applied: the quiz's points never go below 0, so the lines add up to the total.
  const gross = answered ? QUIZ_POINTS + hits : 0;
  const penalty = Math.min(result.penaltyPoints, gross);
  set('[data-penalty-label]', `${messages.penalty} (${result.leaves})`);
  set('[data-penalty-value]', `−${points(penalty)}`);
  root
    .querySelector('[data-quiz-penalty]')
    ?.toggleAttribute('hidden', penalty === 0);
  // A halved day (late, after the grace save was spent): the reading counts half too, and the
  // difference shows as its own line so the lines still add up.
  const counted = result.halved ? halvePoints(readingPoints) : readingPoints;
  const halvedAway =
    readingPoints + gross - penalty - (counted + result.points);
  set('[data-halved-value]', `−${points(halvedAway)}`);
  root
    .querySelector('[data-quiz-halved]')
    ?.toggleAttribute('hidden', !result.halved);
  set('[data-points-total]', `+${points(counted + result.points)}`);
  root.querySelector('[data-quiz-time-up]')?.toggleAttribute('hidden', !timeUp);
  // Grading a quiz also marks its day read.
  root.querySelector('[data-read-status]')?.removeAttribute('hidden');
  root
    .querySelector('[data-quiz-review]')
    ?.replaceChildren(
      ...result.questions.flatMap(
        (question) => reviewItem(root, question, messages, points) ?? []
      )
    );
}
