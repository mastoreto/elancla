import {
  PASSAGE_READING_EVENT,
  type PassageReadingDetail,
  type PassageReadingState,
} from '../types';

/** If the island never reports (its code failed to load), the button must not stay blocked. */
const SILENCE_TIMEOUT_MS = 12000;

/**
 * Keeps the "mark as read" button disabled, with a hint, until the passage reader reports `done`.
 * `unavailable` (or silence) frees it: when the text can't be shown nobody is blocked.
 */
export function initReadingGate(root: HTMLElement): void {
  const hintText = root.dataset.hint ?? '';
  const button = document.querySelector<HTMLButtonElement>('[data-mark-read]');
  if (!button) return;

  const hint = document.createElement('p');
  hint.dataset.readingHint = '';
  hint.className = root.dataset.hintClass ?? '';
  hint.textContent = hintText;
  button.after(hint);

  function apply(state: PassageReadingState): void {
    const blocked = state === 'loading' || state === 'reading';
    if (button) button.disabled = blocked;
    hint.hidden = !blocked;
  }

  let heard = false;
  const onState = (state: PassageReadingState): void => {
    heard = true;
    apply(state);
  };

  window.addEventListener(PASSAGE_READING_EVENT, (event) =>
    onState((event as CustomEvent<PassageReadingDetail>).detail.state)
  );
  apply('loading');
  const current = document.documentElement.dataset.passageReading;
  if (current) onState(current as PassageReadingState);

  // The island hydrates when it scrolls into view: only start counting the silence from then on.
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    setTimeout(() => {
      if (!heard) apply('unavailable');
    }, SILENCE_TIMEOUT_MS);
  }).observe(root);
}
