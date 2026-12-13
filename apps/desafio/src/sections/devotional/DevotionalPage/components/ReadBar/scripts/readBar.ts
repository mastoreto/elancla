import { loadProgress, markDayRead } from 'src/scripts/challengeApi';

interface ReadBarMessages {
  marking: string;
}

/** "Marcar como leído": saves the day through the BFF and then shows it read. */
export function initReadBar(root: HTMLElement): void {
  const day = Number(root.dataset.day);
  const locale = root.dataset.locale ?? 'es';
  const messages = JSON.parse(root.dataset.messages ?? '{}') as ReadBarMessages;
  const button = root.querySelector<HTMLButtonElement>('[data-mark-read]');
  const label = root.querySelector<HTMLElement>('[data-mark-read-label]');
  const status = root.querySelector<HTMLElement>('[data-read-status]');
  const error = root.querySelector<HTMLElement>('[data-save-error]');
  const idleLabel = label?.textContent ?? '';

  function showRead(): void {
    if (button) button.hidden = true;
    if (status) status.hidden = false;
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
      button.disabled = false;
      if (label) label.textContent = idleLabel;
    }
  });

  void loadProgress()
    .then((progress) => {
      if (progress?.entries.some((entry) => entry.day === day)) showRead();
    })
    .catch(() => undefined);
}
