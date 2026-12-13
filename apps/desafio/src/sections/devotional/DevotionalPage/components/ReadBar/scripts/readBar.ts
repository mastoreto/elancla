import { loadProgress, markDayRead } from 'src/scripts/challengeApi';
import {
  type PassageReadingState,
  watchPassageReading,
} from '../../../scripts/passageReading';

interface ReadBarMessages {
  marking: string;
}

/**
 * "Marcar como leído": saves the day through the BFF and then shows it read. While the passage is
 * on screen and not read yet (D-66) the button waits, with a hint.
 */
export function initReadBar(root: HTMLElement): void {
  const day = Number(root.dataset.day);
  const locale = root.dataset.locale ?? 'es';
  const messages = JSON.parse(root.dataset.messages ?? '{}') as ReadBarMessages;
  const button = root.querySelector<HTMLButtonElement>('[data-mark-read]');
  const label = root.querySelector<HTMLElement>('[data-mark-read-label]');
  const status = root.querySelector<HTMLElement>('[data-read-status]');
  const error = root.querySelector<HTMLElement>('[data-save-error]');
  const hint = root.querySelector<HTMLElement>('[data-reading-hint]');
  const idleLabel = label?.textContent ?? '';
  let passageState: PassageReadingState | null = null;

  function applyGate(): void {
    const waiting = passageState === 'reading';
    if (button) button.disabled = waiting;
    const unread = button !== null && !button.hidden;
    if (hint) hint.hidden = !(waiting && unread);
  }

  function showRead(): void {
    if (button) button.hidden = true;
    if (status) status.hidden = false;
    applyGate();
  }

  button?.addEventListener('click', async () => {
    button.disabled = true;
    if (label) label.textContent = messages.marking;
    if (error) error.hidden = true;
    try {
      await markDayRead(day, locale);
      showRead();
    } catch {
      if (error) error.hidden = false;
    } finally {
      if (label) label.textContent = idleLabel;
      applyGate();
    }
  });
  watchPassageReading((state) => {
    passageState = state;
    applyGate();
  });

  void loadProgress()
    .then((progress) => {
      if (progress?.entries.some((entry) => entry.day === day)) showRead();
    })
    .catch(() => undefined);
}
