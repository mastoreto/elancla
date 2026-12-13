/*
 * The reading text size of the "Aa" buttons (devotional and Bible), one choice for the site. It is
 * a scale in the `--text-scale` CSS variable that the reading texts multiply their size by.
 */

const TEXT_SIZE_KEY = 'challenge:text-size';
const SCALES = [1, 1.12, 1.25] as const;

function storedStep(): number {
  const step = Number(localStorage.getItem(TEXT_SIZE_KEY));
  return Number.isInteger(step) && step >= 0 && step < SCALES.length ? step : 0;
}

function apply(step: number): void {
  document.documentElement.style.setProperty(
    '--text-scale',
    String(SCALES[step] ?? 1)
  );
}

/** Applies the stored size and makes every `[data-text-size]` button step through the sizes. */
export function initTextSize(): void {
  let step = storedStep();
  apply(step);
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    '[data-text-size]'
  )) {
    button.addEventListener('click', () => {
      step = (step + 1) % SCALES.length;
      localStorage.setItem(TEXT_SIZE_KEY, String(step));
      apply(step);
    });
  }
}
