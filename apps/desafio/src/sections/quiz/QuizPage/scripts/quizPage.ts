import {
  CORRECT_ANSWER_POINTS,
  QUIZ_POINTS,
} from '@ancla/contracts/challenges/challengeScore';
import { loadProgress, markDayRead } from 'src/scripts/challengeApi';
import { fillTemplate } from 'src/utils/fillTemplate';
import { pluralize } from 'src/utils/pluralize';

interface QuizMessages {
  correct: string;
  incorrect: string;
  correctAnswer: string;
  score: string;
  questionOf: string;
  points: string;
  resultGood: string;
  resultDone: string;
  rightAnswers: string;
  rightAnswersOne: string;
  yourAnswer: string;
  rightOption: string;
  reviewWrong: string;
}

type OptionState = 'correct' | 'answer' | 'incorrect' | 'dimmed';

const optionText = (option: Element | undefined): string =>
  option?.querySelector('[data-option-text]')?.textContent?.trim() ?? '';

function optionState(
  index: number,
  choice: number,
  correct: number
): OptionState {
  if (index === choice) return index === correct ? 'correct' : 'incorrect';
  return index === correct ? 'answer' : 'dimmed';
}

/**
 * The quiz one question at a time, graded in the browser (D-62: the answer travels with the
 * question; the points come from the API), then its result. Finishing it saves the answers, which
 * also marks the day as read. Without the script every question shows at once.
 */
export function initQuizPage(root: HTMLElement): void {
  const day = Number(root.dataset.day);
  const locale = root.dataset.locale ?? 'es';
  const messages = JSON.parse(root.dataset.messages ?? '{}') as QuizMessages;
  const questions = [
    ...root.querySelectorAll<HTMLElement>('[data-quiz-question]'),
  ];
  const segments = [
    ...root.querySelectorAll<HTMLElement>('[data-quiz-segment]'),
  ];
  const steps = root.querySelector<HTMLElement>('[data-quiz-steps]');
  const result = root.querySelector<HTMLElement>('[data-quiz-result]');
  const status = root.querySelector<HTMLElement>('[data-read-status]');
  const error = root.querySelector<HTMLElement>('[data-save-error]');
  const answers: (number | null)[] = questions.map(() => null);
  let current = 0;

  const set = (selector: string, text: string): void => {
    const element = root.querySelector<HTMLElement>(selector);
    if (element) element.textContent = text;
  };
  const correctOf = (index: number): number =>
    Number(questions[index]?.dataset.correct);
  const allAnswered = (): boolean =>
    answers.length > 0 && answers.every((answer) => answer !== null);
  const rightCount = (): number =>
    answers.filter((answer, index) => answer === correctOf(index)).length;
  const earned = (): number =>
    answers.some((answer) => answer !== null)
      ? QUIZ_POINTS + rightCount() * CORRECT_ANSWER_POINTS
      : 0;

  /** Shows the current question, or the result once every one is answered. */
  function showStep(): void {
    const done = current >= questions.length;
    questions.forEach((question, index) => {
      question.hidden = index !== current;
    });
    segments.forEach((segment, index) => {
      segment.dataset.reached = String(index <= current);
    });
    set(
      '[data-quiz-counter]',
      fillTemplate(messages.questionOf, {
        current: Math.min(current + 1, questions.length),
        total: questions.length,
      })
    );
    if (steps) steps.hidden = done;
    if (result) result.hidden = !done;
    if (done) showResult();
  }

  function showAnswer(questionIndex: number, choice: number): void {
    const question = questions[questionIndex];
    if (!question) return;
    const correct = correctOf(questionIndex);
    answers[questionIndex] = choice;
    const options = [
      ...question.querySelectorAll<HTMLButtonElement>('[data-quiz-option]'),
    ];
    for (const option of options) {
      const index = Number(option.dataset.quizOption);
      const state = optionState(index, choice, correct);
      option.disabled = true;
      option.setAttribute('aria-pressed', String(index === choice));
      option.dataset.state = state;
      const tag = option.querySelector<HTMLElement>('[data-option-tag]');
      if (tag)
        tag.textContent =
          index === choice
            ? messages.yourAnswer
            : state === 'answer'
              ? messages.rightOption
              : '';
    }
    const isRight = choice === correct;
    question
      .querySelector<HTMLElement>('[data-feedback-top]')
      ?.setAttribute('data-correct', String(isRight));
    const title = question.querySelector<HTMLElement>('[data-feedback-title]');
    if (title)
      title.textContent = isRight ? messages.correct : messages.incorrect;
    const answer = question.querySelector<HTMLElement>(
      '[data-feedback-answer]'
    );
    if (answer) {
      answer.textContent = isRight
        ? ''
        : fillTemplate(messages.correctAnswer, {
            answer: optionText(options[correct]),
          });
      answer.hidden = isRight;
    }
    question.querySelector('[data-quiz-hint]')?.setAttribute('hidden', '');
    question.querySelector('[data-quiz-feedback]')?.removeAttribute('hidden');
    question.querySelector('[data-quiz-next]')?.removeAttribute('hidden');
    set(
      '[data-quiz-points]',
      fillTemplate(messages.points, { points: earned() })
    );
  }

  function reviewItem(question: HTMLElement, index: number): Node | null {
    const template = root.querySelector<HTMLTemplateElement>(
      '[data-quiz-review-item]'
    );
    const item = template?.content.firstElementChild?.cloneNode(true);
    if (!(item instanceof HTMLElement)) return null;
    const options = question.querySelectorAll('[data-quiz-option]');
    const choice = answers[index] ?? -1;
    const isRight = choice === correctOf(index);
    item.dataset.correct = String(isRight);
    const prompt = item.querySelector('[data-review-question]');
    if (prompt)
      prompt.textContent = question.querySelector('h2')?.textContent ?? '';
    const answer = item.querySelector('[data-review-answer]');
    if (answer)
      answer.textContent = isRight
        ? optionText(options[choice])
        : fillTemplate(messages.reviewWrong, {
            chosen: optionText(options[choice]),
            answer: optionText(options[correctOf(index)]),
          });
    return item;
  }

  function showResult(): void {
    const right = rightCount();
    set(
      '[data-result-title]',
      right * 2 >= questions.length ? messages.resultGood : messages.resultDone
    );
    set(
      '[data-quiz-score]',
      fillTemplate(messages.score, { right, total: questions.length })
    );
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
    set('[data-points-correct]', `+${right * CORRECT_ANSWER_POINTS}`);
    // An article's quiz also brings its reading's points (`data-reading-points`).
    const total = Number(root.dataset.readingPoints ?? 0) + earned();
    set('[data-points-total]', `+${total}`);
    root
      .querySelector('[data-quiz-review]')
      ?.replaceChildren(
        ...questions.flatMap(
          (question, index) => reviewItem(question, index) ?? []
        )
      );
  }

  async function save(): Promise<void> {
    if (error) error.hidden = true;
    try {
      await markDayRead(day, locale, answers as number[]);
      if (status) status.hidden = false;
    } catch {
      if (error) error.hidden = false;
    }
  }

  questions.forEach((question, questionIndex) => {
    question.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target.closest('[data-quiz-next]')) {
        current = questionIndex + 1;
        showStep();
        window.scrollTo({ top: 0 });
        return;
      }
      const option = target.closest<HTMLElement>('[data-quiz-option]');
      if (!option || answers[questionIndex] !== null) return;
      showAnswer(questionIndex, Number(option.dataset.quizOption));
      if (allAnswered()) void save();
    });
  });
  root
    .querySelector('[data-save-retry]')
    ?.addEventListener('click', () => void save());
  if (questions.length > 0) showStep();

  void loadProgress()
    .then((progress) => {
      const entry = progress?.entries.find((item) => item.day === day);
      if (!entry?.quizAnswers) return;
      entry.quizAnswers.forEach((choice, index) => {
        if (index < questions.length) showAnswer(index, choice);
      });
      if (status) status.hidden = false;
      // Back on a finished quiz: straight to its result.
      if (allAnswered()) {
        current = questions.length;
        showStep();
      }
    })
    .catch(() => undefined);
}
