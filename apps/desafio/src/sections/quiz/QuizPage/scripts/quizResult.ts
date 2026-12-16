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

const isRight = (question: QuizResultQuestionDto): boolean =>
  question.answer === question.correctIndex;

function reviewText(
  question: QuizResultQuestionDto,
  messages: QuizMessages
): string {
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
  messages: QuizMessages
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
  set('[data-review-answer]', reviewText(question, messages));
  set('[data-review-explanation]', question.explanation ?? '');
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
  const answered = result.questions.some(
    (question) => question.answer !== null
  );
  const hits = result.questions
    .filter(isRight)
    .reduce((sum, question) => sum + question.points, 0);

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
        (question) => reviewItem(root, question, messages) ?? []
      )
    );
}
