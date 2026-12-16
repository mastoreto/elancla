import type {
  FairPlayNoticeDto,
  QuizAttemptDto,
  QuizResultDto,
} from '@ancla/contracts';
import { QUIZ_LEAVE_PENALTY } from '@ancla/contracts/challenges/challengeScore';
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
import type { OpenQuiz, QuizMessages } from '../types';
import { renderQuizResult } from './quizResult';
import { type QuizSteps, renderQuizSteps } from './quizSteps';

const MS_PER_SECOND = 1000;
const NOT_FOUND = 404;
/** The timer turns red for the last minute. */
const LOW_TIME_SECONDS = 60;

type View = 'gate' | 'steps' | 'result';

/**
 * The server-graded quiz of a day (plan 1.14): a warning first; once started, the questions come
 * without answers, every time the visitor leaves the page (hidden tab or lost focus) is reported
 * and costs points, the answers go when the time runs out, and the graded result shows last.
 * An open attempt is picked up again (the server counts coming back as a leave); a submitted one
 * opens straight on its result.
 */
export function initQuizPage(root: HTMLElement): void {
  const day = Number(root.dataset.day);
  const locale = root.dataset.locale ?? 'es';
  const readingPoints = Number(root.dataset.readingPoints ?? 0);
  const messages = JSON.parse(root.dataset.messages ?? '{}') as QuizMessages;
  const part = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector);
  const views: Record<View, HTMLElement | null> = {
    gate: part('[data-quiz-gate]'),
    steps: part('[data-quiz-steps]'),
    result: part('[data-quiz-result]'),
  };
  const startButton = part<HTMLButtonElement>('[data-quiz-start]');
  const timer = part('[data-quiz-timer]');

  const tracker = createLeaveTracker();
  let attemptId: string | null = null;
  let steps: QuizSteps | null = null;
  let deadline = 0;
  let countdown: ReturnType<typeof setInterval> | undefined;
  // Leaves are sent one after the other, and sending the answers waits for them.
  let pending: Promise<unknown> = Promise.resolve();
  let finished = false;

  function showView(view: View): void {
    for (const [name, element] of Object.entries(views))
      if (element) element.hidden = name !== view;
    window.scrollTo({ top: 0 });
  }

  function showText(selector: string, text: string | null): void {
    const element = part(selector);
    if (!element) return;
    element.textContent = text ?? '';
    element.hidden = text === null;
  }

  function showLeaves(leaves: number, penaltyPoints: number): void {
    showText(
      '[data-quiz-left-warning]',
      leaves === 0
        ? null
        : fillTemplate(messages.leftWarning, {
            penalty: formatPoints(QUIZ_LEAVE_PENALTY, locale),
            total: formatPoints(penaltyPoints, locale),
          })
    );
  }

  function startCountdown(): void {
    clearInterval(countdown);
    const tick = () => {
      const left = Math.ceil((deadline - Date.now()) / MS_PER_SECOND);
      if (timer) {
        timer.textContent = formatCountdown(left);
        timer.dataset.low = String(left <= LOW_TIME_SECONDS);
      }
      if (left > 0) return;
      clearInterval(countdown);
      void send(true);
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
        if (leave && !finished) showLeaves(leave.leaves, leave.penaltyPoints);
      })
      // A closed or missing attempt has nothing left to record; sending the answers will say so.
      .catch(() => undefined);
  }

  const onVisibility = () => {
    if (document.hidden) tracker.markAway(Date.now());
    else if (tracker.markBack(Date.now())) reportLeave();
  };
  const onBlur = () => tracker.markAway(Date.now());
  const onFocus = () => {
    if (tracker.markBack(Date.now())) reportLeave();
  };
  function watchLeaving(): void {
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
  }
  function stopWatching(): void {
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('focus', onFocus);
    clearInterval(countdown);
  }

  function open(quiz: OpenQuiz): void {
    attemptId = quiz.attemptId;
    finished = false;
    steps = renderQuizSteps(root, quiz, {
      messages,
      locale,
      onSubmit: () => void send(false),
    });
    showLeaves(quiz.leaves, quiz.penaltyPoints);
    showText('[data-quiz-send-error]', null);
    showView('steps');
    deadline = Date.now() + quiz.remainingSeconds * MS_PER_SECOND;
    startCountdown();
    watchLeaving();
  }

  function finish(result: QuizResultDto, timeUp: boolean): void {
    finished = true;
    stopWatching();
    renderQuizResult(root, result, { messages, locale, readingPoints, timeUp });
    showView('result');
  }

  function render(quiz: QuizAttemptDto | null): void {
    if (quiz?.status === 'open') open(quiz);
    else if (quiz?.status === 'submitted') finish(quiz.result, false);
  }

  async function send(timeUp: boolean): Promise<void> {
    const id = attemptId;
    if (!id || finished || !steps) return;
    finished = true;
    stopWatching();
    steps.setSending(true);
    showText('[data-quiz-send-error]', null);
    try {
      await pending;
      const graded = await submitQuiz(id, steps.answers(), steps.openAnswers());
      if (graded?.status !== 'submitted') throw new Error('Quiz not graded');
      finish(graded.result, timeUp);
    } catch {
      // Nothing was graded: the visitor can send again while there is time left.
      finished = false;
      watchLeaving();
      if (Date.now() < deadline) startCountdown();
      steps.setSending(false);
      showText('[data-quiz-send-error]', messages.sendError);
    }
  }

  /**
   * The church's fair-play notice (plan 1.15): its own text replaces the default one, and with the
   * notice off the quiz starts right away (the time limit and the penalties still apply).
   */
  function applyFairPlay(fairPlay: FairPlayNoticeDto | undefined): void {
    if (!fairPlay) return;
    const text = part('[data-quiz-gate-text]');
    if (fairPlay.message && text) {
      text.replaceChildren(
        ...fairPlay.message.split('\n\n').map((paragraph) => {
          const element = document.createElement('p');
          element.className = text.firstElementChild?.className ?? '';
          element.textContent = paragraph;
          return element;
        })
      );
    }
    if (!fairPlay.enabled) {
      if (text) text.hidden = true;
      startButton?.click();
    }
  }

  startButton?.addEventListener('click', async () => {
    const idleLabel = startButton.textContent ?? messages.start;
    startButton.disabled = true;
    startButton.textContent = messages.starting;
    showText('[data-quiz-error]', null);
    try {
      render(await startQuiz(day, locale));
    } catch (error) {
      const missing =
        error instanceof ChallengeApiError && error.status === NOT_FOUND;
      showText(
        '[data-quiz-error]',
        missing ? messages.unavailable : messages.loadError
      );
    } finally {
      startButton.disabled = false;
      startButton.textContent = idleLabel;
    }
  });

  void loadQuiz(day)
    .then((quiz) => {
      if (quiz.status === 'submitted') return render(quiz);
      if (quiz.status === 'not_started') return applyFairPlay(quiz.fairPlay);
      if (quiz.status !== 'open') return;
      part('[data-quiz-resume]')?.removeAttribute('hidden');
      if (startButton) startButton.textContent = messages.resume;
    })
    .catch(() => undefined);
}
