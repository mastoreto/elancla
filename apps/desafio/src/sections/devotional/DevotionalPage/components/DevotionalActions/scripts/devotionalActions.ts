import { loadProgress, markDayRead } from 'src/scripts/challengeApi';
import { QUIZ_SUBMITTED_EVENT } from './quizSubmittedEvent';

interface ActionMessages {
  marking: string;
  markRead: string;
}

/**
 * Marks the day as read. The quiz is graded on the server (plan 1.14) by its own component, which
 * announces when it is done: finishing a quiz also marks its day as read.
 */
export function initDevotionalActions(root: HTMLElement): void {
  const day = Number(root.dataset.day);
  const locale = root.dataset.locale ?? 'es';
  const messages = JSON.parse(root.dataset.messages ?? '{}') as ActionMessages;
  const button = root.querySelector<HTMLButtonElement>('[data-mark-read]');
  const status = root.querySelector<HTMLElement>('[data-read-status]');
  const error = root.querySelector<HTMLElement>('[data-save-error]');

  function showRead(): void {
    if (button) button.hidden = true;
    if (status) status.hidden = false;
  }

  async function save(): Promise<void> {
    if (!button) return;
    button.disabled = true;
    button.textContent = messages.marking;
    if (error) error.hidden = true;
    try {
      await markDayRead(day, locale);
      showRead();
    } catch {
      if (error) error.hidden = false;
    } finally {
      button.disabled = false;
      button.textContent = messages.markRead;
    }
  }

  root.addEventListener(QUIZ_SUBMITTED_EVENT, showRead);
  button?.addEventListener('click', () => void save());

  void loadProgress()
    .then((progress) => {
      if (progress?.entries.some((item) => item.day === day)) showRead();
    })
    .catch(() => undefined);
}
