import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { fillTemplate } from 'src/utils/fillTemplate';
import type { OpenQuiz, QuizMessages } from '../types';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const SUBMIT_TEST_ID = 'devotional-quiz-submit';

interface StepsOptions {
  messages: QuizMessages;
  locale: string;
  /** The last question's button: send the answers. */
  onSubmit: () => void;
}

export interface QuizSteps {
  /** The option picked for each question, in order; `null` = left blank. */
  answers: () => (number | null)[];
  /**
   * What was written for each open question, aligned with the questions, or `undefined` when the
   * quiz has none (an older server never sends them, so nothing extra travels).
   */
  openAnswers: () => (string | null)[] | undefined;
  /** While the answers travel, the send button says so and waits. */
  setSending: (sending: boolean) => void;
}

function cloneTemplate(root: HTMLElement, selector: string): HTMLElement {
  const template = root.querySelector<HTMLTemplateElement>(selector);
  const node = template?.content.firstElementChild?.cloneNode(true);
  if (!(node instanceof HTMLElement))
    throw new Error(`Missing quiz template ${selector}`);
  return node;
}

const setText = (scope: ParentNode, selector: string, text: string): void => {
  const element = scope.querySelector<HTMLElement>(selector);
  if (element) element.textContent = text;
};

/**
 * The open quiz one question at a time, as the server served it: without answers, so a pick is
 * only marked and can still change until the next question. The last one sends the answers.
 */
export function renderQuizSteps(
  root: HTMLElement,
  quiz: OpenQuiz,
  { messages, locale, onSubmit }: StepsOptions
): QuizSteps {
  const answers: (number | null)[] = quiz.questions.map(() => null);
  const written: (string | null)[] = quiz.questions.map(() => null);
  const total = quiz.questions.length;
  let current = 0;

  const segmentsHost = root.querySelector<HTMLElement>('[data-quiz-segments]');
  const segments = quiz.questions.map(() =>
    cloneTemplate(root, '[data-quiz-segment-template]')
  );
  segmentsHost?.replaceChildren(...segments);
  // The number of questions is only known now (a dynamic value: an inline style is the way).
  if (segmentsHost)
    segmentsHost.style.gridTemplateColumns = `repeat(${total}, minmax(0, 1fr))`;

  let sendButton: HTMLButtonElement | null = null;
  const questions = quiz.questions.map((question, questionIndex) => {
    const node = cloneTemplate(root, '[data-quiz-question-template]');
    const promptId = `quiz-question-${questionIndex}`;
    node.setAttribute('aria-labelledby', promptId);
    const prompt = node.querySelector<HTMLElement>('[data-quiz-prompt]');
    if (prompt) {
      prompt.id = promptId;
      prompt.textContent = question.prompt;
    }
    setText(
      node,
      '[data-quiz-meta]',
      fillTemplate(messages.questionMeta, {
        level: question.level,
        points: formatPoints(question.points, locale),
      })
    );
    const next = node.querySelector<HTMLButtonElement>('[data-quiz-next]');
    const isLast = questionIndex === total - 1;
    setText(
      node,
      '[data-quiz-next-label]',
      isLast ? messages.submit : messages.nextQuestion
    );
    if (next && isLast) {
      next.dataset.testid = SUBMIT_TEST_ID;
      sendButton = next;
    }
    next?.addEventListener('click', () => {
      if (isLast) return onSubmit();
      current = questionIndex + 1;
      showStep();
      window.scrollTo({ top: 0 });
    });

    if (question.kind === 'open') {
      // An open question is answered by writing: no options, the button waits for some text.
      node.querySelector<HTMLElement>('[data-quiz-options]')?.remove();
      node
        .querySelector<HTMLElement>('[data-quiz-hint]')
        ?.replaceChildren(messages.openHint);
      const field = node.querySelector<HTMLElement>('[data-quiz-open]');
      const input = node.querySelector<HTMLTextAreaElement>(
        '[data-quiz-open-input]'
      );
      field?.removeAttribute('hidden');
      input?.setAttribute('aria-labelledby', promptId);
      input?.addEventListener('input', () => {
        const text = input.value.trim();
        written[questionIndex] = text === '' ? null : text;
        if (next) next.disabled = text === '';
      });
      return node;
    }
    node.querySelector<HTMLElement>('[data-quiz-open]')?.remove();
    const group = node.querySelector<HTMLElement>('[data-quiz-options]');
    group?.setAttribute('aria-labelledby', promptId);
    const options = question.options.map((text, optionIndex) => {
      const option = cloneTemplate(root, '[data-quiz-option-template]');
      setText(
        option,
        '[data-option-letter]',
        OPTION_LETTERS[optionIndex] ?? ''
      );
      setText(option, '[data-option-text]', text);
      option.addEventListener('click', () => {
        answers[questionIndex] = optionIndex;
        for (const sibling of options)
          sibling.setAttribute('aria-pressed', String(sibling === option));
        if (next) next.disabled = false;
      });
      return option;
    });
    group?.replaceChildren(...options);
    return node;
  });
  root.querySelector('[data-quiz-questions]')?.replaceChildren(...questions);

  function showStep(): void {
    questions.forEach((question, index) => {
      question.hidden = index !== current;
    });
    segments.forEach((segment, index) => {
      segment.dataset.reached = String(index <= current);
    });
    setText(
      root,
      '[data-quiz-counter]',
      fillTemplate(messages.questionOf, { current: current + 1, total })
    );
  }
  showStep();

  return {
    answers: () => [...answers],
    openAnswers: () =>
      quiz.questions.some((question) => question.kind === 'open')
        ? [...written]
        : undefined,
    setSending(sending) {
      const button = sendButton as HTMLButtonElement | null;
      if (!button) return;
      button.disabled = sending;
      setText(
        button,
        '[data-quiz-next-label]',
        sending ? messages.submitting : messages.submit
      );
    },
  };
}
