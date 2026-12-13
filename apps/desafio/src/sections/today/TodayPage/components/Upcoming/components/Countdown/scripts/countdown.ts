import { type PluralForms, pluralize } from 'src/utils/pluralize';
import { type CountdownParts, countdownParts } from '../utils/countdownParts';

const MS_PER_MINUTE = 60_000;

type CountdownForms = Record<keyof CountdownParts, PluralForms>;

/** Ticks the server-rendered countdown once a minute, on the minute it changes. */
export function initCountdown(root: HTMLElement): void {
  const target = Date.parse(root.dataset.target ?? '');
  if (Number.isNaN(target)) return;
  const locale = root.dataset.locale ?? 'es';
  const forms = JSON.parse(root.dataset.forms ?? '{}') as CountdownForms;
  const units = Object.keys(forms) as (keyof CountdownParts)[];

  function paint(): number {
    const now = Date.now();
    const parts = countdownParts(target, now);
    for (const unit of units) {
      const value = root.querySelector(`[data-countdown-value="${unit}"]`);
      const label = root.querySelector(`[data-countdown-label="${unit}"]`);
      if (value) value.textContent = String(parts[unit]);
      if (label)
        label.textContent = pluralize(locale, parts[unit], forms[unit]);
    }
    return target - now;
  }

  function schedule(): void {
    const left = paint();
    if (left <= 0) return;
    // The next change is when the remaining time crosses a whole minute.
    const untilChange = left % MS_PER_MINUTE || MS_PER_MINUTE;
    window.setTimeout(schedule, untilChange);
  }

  schedule();
}
