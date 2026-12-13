import type { QuizAttemptDto, QuizResultDto } from '@ancla/contracts';
import { QUIZ_LEAVE_PENALTY } from '@ancla/contracts';
import {
  createLeaveTracker,
  formatCountdown,
  formatPoints,
} from '@ancla/contracts/challenges/quizFairPlay';
import {
  ChallengeApiError,
  leaveQuiz,
  loadQuiz,
  startQuiz,
  submitQuiz,
} from 'src/scripts/challengeApi';
import { fillTemplate } from 'src/utils/fillTemplate';
import { QUIZ_SUBMITTED_EVENT } from '../../../scripts/quizSubmittedEvent';

interface QuizMessages {
  quizCorrect: string;
  quizIncorrect: string;
  quizScore: string;
  quizTimeLeft: string;
  quizStarting: string;
  quizStart: string;
  quizSubmit: string;
  quizSubmitting: string;
  quizLeftWarning: string;
  quizTimeUp: string;
  quizPoints: string;
  quizPenaltyNote: string;
  quizLevel: string;
  quizQuestionWorth: string;
  quizLoadError: string;
  quizUnavailable: string;
}

type OpenQuiz = Extract<QuizAttemptDto, { status: 'open' }>;

const MS_PER_SECOND = 1000;
const NOT_FOUND = 404;

/**
 * The server-graded quiz of a day (plan 1.14). It shows a warning first, serves the questions
 * without answers once the participant starts, counts every time they leave the page (hidden tab
 * or lost focus) and shows the graded result after sending. Nothing here knows the answers.
 */
export function initDevotionalQuiz(root: HTMLElement): void {
  const day = Number(root.dataset.day);
  const locale = root.dataset.locale ?? 'es';
  const messages = JSON.parse(root.dataset.messages ?? '{}') as QuizMessages;
  const part = <T extends HTMLElement>(selector: string) =>
    root.querySelector<T>(selector);
  const gate = part('[data-quiz-gate]');
  const openView = part('[data-quiz-open]');
  const resultView = part('[data-quiz-result]');
  const startButton = part<HTMLButtonElement>('[data-quiz-start]');
  const submitButton = part<HTMLButtonElement>('[data-quiz-submit]');
  const resumeNote = part('[data-quiz-resume]');
  const timer = part('[data-quiz-timer]');
  const leftWarning = part('[data-quiz-left-warning]');
  const errorText = part('[data-quiz-error]');
  const questionsHost = part('[data-quiz-questions]');
  const resultHost = part('[data-quiz-result-questions]');
  const questionTemplate = part<HTMLTemplateElement>(
    '[data-quiz-question-template]'
  );
  const optionTemplate = part<HTMLTemplateElement>(
    '[data-quiz-option-template]'
  );

  const tracker = createLeaveTracker();
  let attemptId: string | null = null;
  let answers: (number | null)[] = [];
  let deadline = 0;
  let countdown: ReturnType<typeof setInterval> | undefined;
  // Leaves are sent one after the other, and sending the answers waits for them.
  let pending: Promise<unknown> = Promise.resolve();
  let finished = false;

  const show = (view: HTMLElement | null, visible: boolean) => {
    if (view) view.hidden = !visible;
  };
  const showError = (text: string | null) => {
    if (!errorText) return;
    errorText.textContent = text ?? '';
    errorText.hidden = text === null;
  };

  function cloneFrom<T extends HTMLElement>(
    template: HTMLTemplateElement | null,
    selector: string
  ): T {
    const node = template?.content.querySelector<T>(selector)?.cloneNode(true);
    if (!node) throw new Error(`Missing quiz template ${selector}`);
    return node as T;
  }

  function showLevel(selector: string, level: number): void {
    const label = part(selector);
    if (label) label.textContent = fillTemplate(messages.quizLevel, { level });
  }

  function showWorth(node: HTMLElement, points: number): void {
    const worth = node.querySelector('[data-quiz-worth]');
    if (worth)
      worth.textContent = fillTemplate(messages.quizQuestionWorth, {
        points: formatPoints(points, locale),
      });
  }

  function renderOpen(quiz: OpenQuiz): void {
    attemptId = quiz.attemptId;
    showLevel('[data-quiz-level]', quiz.level);
    answers = quiz.questions.map(() => null);
    questionsHost?.replaceChildren();
    quiz.questions.forEach((question, questionIndex) => {
      const node = cloneFrom<HTMLElement>(
        questionTemplate,
        '[data-quiz-question]'
      );
      const prompt = node.querySelector('[data-quiz-prompt]');
      if (prompt)
        prompt.textContent = `${questionIndex + 1}. ${question.prompt}`;
      showWorth(node, question.points);
      const options = node.querySelector('[data-quiz-options]');
      question.options.forEach((text, optionIndex) => {
        const option = cloneFrom<HTMLButtonElement>(
          optionTemplate,
          '[data-quiz-option]'
        );
        option.textContent = text;
        option.dataset.quizOption = String(optionIndex);
        option.addEventListener('click', () => {
          answers[questionIndex] = optionIndex;
          for (const sibling of node.querySelectorAll<HTMLButtonElement>(
            '[data-quiz-option]'
          ))
            sibling.setAttribute('aria-pressed', String(sibling === option));
          if (submitButton)
            submitButton.disabled = answers.every((value) => value === null);
        });
        options?.append(option);
      });
      questionsHost?.append(node);
    });
    if (submitButton) submitButton.disabled = true;
    setLeaveWarning(quiz.leaves, null);
    show(gate, false);
    show(resultView, false);
    show(openView, true);
    deadline = Date.now() + quiz.remainingSeconds * MS_PER_SECOND;
    startCountdown();
    watchLeaving();
  }

  function setLeaveWarning(leaves: number, penalty: number | null): void {
    if (!leftWarning) return;
    if (leaves === 0 || penalty === null) {
      leftWarning.hidden = true;
      return;
    }
    leftWarning.textContent = fillTemplate(messages.quizLeftWarning, {
      penalty: formatPoints(penalty, locale),
      total: formatPoints(leaves * QUIZ_LEAVE_PENALTY, locale),
    });
    leftWarning.hidden = false;
  }

  function startCountdown(): void {
    clearInterval(countdown);
    const tick = () => {
      const left = Math.ceil((deadline - Date.now()) / MS_PER_SECOND);
      if (timer)
        timer.textContent = fillTemplate(messages.quizTimeLeft, {
          time: formatCountdown(left),
        });
      if (left <= 0) {
        clearInterval(countdown);
        void send(true);
      }
    };
    tick();
    countdown = setInterval(tick, MS_PER_SECOND);
  }

  function reportLeave(): void {
    const id = attemptId;
    if (!id || finished) return;
    pending = pending
      .then(() => leaveQuiz(id))
      .then((leave) => {
        if (leave && !finished)
          setLeaveWarning(leave.leaves, QUIZ_LEAVE_PENALTY);
      })
      // A closed or missing attempt has nothing left to record; sending the answers will say so.
      .catch(() => undefined);
  }

  const onHidden = () => {
    if (document.hidden) tracker.markAway(Date.now());
    else if (tracker.markBack(Date.now())) reportLeave();
  };
  const onBlur = () => tracker.markAway(Date.now());
  const onFocus = () => {
    if (tracker.markBack(Date.now())) reportLeave();
  };
  function watchLeaving(): void {
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
  }
  function stopWatching(): void {
    document.removeEventListener('visibilitychange', onHidden);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('focus', onFocus);
  }

  function renderResult(result: QuizResultDto): void {
    finished = true;
    stopWatching();
    clearInterval(countdown);
    resultHost?.replaceChildren();
    showLevel('[data-quiz-result-level]', result.level);
    result.questions.forEach((question, questionIndex) => {
      const node = cloneFrom<HTMLElement>(
        questionTemplate,
        '[data-quiz-question]'
      );
      const prompt = node.querySelector('[data-quiz-prompt]');
      if (prompt)
        prompt.textContent = `${questionIndex + 1}. ${question.prompt}`;
      showWorth(node, question.points);
      const options = node.querySelector('[data-quiz-options]');
      question.options.forEach((text, optionIndex) => {
        const option = cloneFrom<HTMLButtonElement>(
          optionTemplate,
          '[data-quiz-option]'
        );
        option.textContent = text;
        option.disabled = true;
        option.setAttribute(
          'aria-pressed',
          String(optionIndex === question.answer)
        );
        if (optionIndex === question.correctIndex)
          option.dataset.state = 'correct';
        else if (optionIndex === question.answer)
          option.dataset.state = 'incorrect';
        options?.append(option);
      });
      const feedback = node.querySelector<HTMLElement>('[data-quiz-feedback]');
      if (feedback) {
        feedback.textContent =
          question.answer === question.correctIndex
            ? messages.quizCorrect
            : fillTemplate(messages.quizIncorrect, {
                answer: question.options[question.correctIndex] ?? '',
              });
        feedback.hidden = false;
      }
      const explanation = node.querySelector<HTMLElement>(
        '[data-quiz-explanation]'
      );
      if (explanation && question.explanation) {
        explanation.textContent = question.explanation;
        explanation.hidden = false;
      }
      resultHost?.append(node);
    });
    const score = part('[data-quiz-score]');
    if (score)
      score.textContent = fillTemplate(messages.quizScore, {
        right: result.correctCount,
        total: result.total,
      });
    const points = part('[data-quiz-points]');
    if (points)
      points.textContent = fillTemplate(messages.quizPoints, {
        points: formatPoints(result.points, locale),
      });
    const penalty = part('[data-quiz-penalty]');
    if (penalty) {
      penalty.hidden = result.leaves === 0;
      penalty.textContent = fillTemplate(messages.quizPenaltyNote, {
        penalty: formatPoints(result.penaltyPoints, locale),
      });
    }
    show(gate, false);
    show(openView, false);
    show(resultView, true);
    root.dispatchEvent(
      new CustomEvent(QUIZ_SUBMITTED_EVENT, { bubbles: true })
    );
  }

  function render(quiz: QuizAttemptDto | null): void {
    if (quiz?.status === 'open') renderOpen(quiz);
    else if (quiz?.status === 'submitted') renderResult(quiz.result);
  }

  async function send(timeUp: boolean): Promise<void> {
    const id = attemptId;
    if (!id || finished) return;
    finished = true;
    stopWatching();
    clearInterval(countdown);
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = messages.quizSubmitting;
    }
    showError(null);
    try {
      await pending;
      const graded = await submitQuiz(id, answers);
      if (timeUp && leftWarning) {
        leftWarning.textContent = messages.quizTimeUp;
        leftWarning.hidden = false;
      }
      finished = false;
      render(graded);
    } catch {
      // Nothing was graded: let the participant try sending again (the time may be left).
      finished = false;
      watchLeaving();
      if (Date.now() < deadline) startCountdown();
      showError(messages.quizLoadError);
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = messages.quizSubmit;
      }
    }
  }

  startButton?.addEventListener('click', async () => {
    startButton.disabled = true;
    startButton.textContent = messages.quizStarting;
    showError(null);
    try {
      render(await startQuiz(day, locale));
    } catch (error) {
      const missing =
        error instanceof ChallengeApiError && error.status === NOT_FOUND;
      showError(missing ? messages.quizUnavailable : messages.quizLoadError);
    } finally {
      startButton.disabled = false;
      startButton.textContent = messages.quizStart;
    }
  });
  submitButton?.addEventListener('click', () => void send(false));

  // A submitted quiz shows its result at once; an open one explains that coming back is a leave.
  void loadQuiz(day)
    .then((quiz) => {
      if (quiz.status === 'submitted') render(quiz);
      else if (quiz.status === 'open') show(resumeNote, true);
    })
    .catch(() => undefined);
}
