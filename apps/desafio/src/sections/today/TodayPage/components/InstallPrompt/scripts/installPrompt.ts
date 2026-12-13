import { isInstallDismissed } from '../utils/installDismissal';
import { type InstallTarget, installTarget } from '../utils/installTarget';

const DISMISSED_AT_KEY = 'desafio:install-prompt-dismissed-at';

/** Opened from the Home Screen (iOS sets `navigator.standalone`) or as an installed app. */
function isInstalled(): boolean {
  const iosStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return (
    iosStandalone || window.matchMedia('(display-mode: standalone)').matches
  );
}

function readDismissedAt(): string | null {
  try {
    return localStorage.getItem(DISMISSED_AT_KEY);
  } catch {
    // Storage can be blocked (private mode, strict settings): then it was never dismissed.
    return null;
  }
}

function rememberDismissal(): void {
  try {
    localStorage.setItem(DISMISSED_AT_KEY, String(Date.now()));
  } catch {
    // Without storage the card only stays closed for this visit, which is acceptable.
  }
}

/** Shows only the parts meant for this device (`data-install-only` lists their targets). */
function showPartsFor(
  root: HTMLElement,
  target: Exclude<InstallTarget, null>
): void {
  for (const part of root.querySelectorAll<HTMLElement>(
    '[data-install-only]'
  )) {
    part.hidden = !(part.dataset.installOnly ?? '').split(' ').includes(target);
  }
  const visibleNumbers = root.querySelectorAll<HTMLElement>(
    'li:not([hidden]) [data-install-step-number]'
  );
  visibleNumbers.forEach((number, index) => {
    number.textContent = String(index + 1);
  });
}

function wireSheet(root: HTMLElement): void {
  const sheet = root.querySelector<HTMLDialogElement>('[data-install-steps]');
  if (!sheet) return;
  root
    .querySelector('[data-install-open]')
    ?.addEventListener('click', () => sheet.showModal());
  for (const button of sheet.querySelectorAll('[data-install-close]')) {
    button.addEventListener('click', () => sheet.close());
  }
  // A tap on the backdrop lands on the dialog itself (its content is an inner box).
  sheet.addEventListener('click', (event) => {
    if (event.target === sheet) sheet.close();
  });
}

/** Reveals the install suggestion on phones that can install the challenge and haven't yet. */
export function initInstallPrompt(root: HTMLElement): void {
  if (isInstalled() || isInstallDismissed(readDismissedAt(), Date.now()))
    return;
  const target = installTarget({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
  });
  if (!target) return;

  showPartsFor(root, target);
  wireSheet(root);
  root
    .querySelector('[data-install-dismiss]')
    ?.addEventListener('click', () => {
      rememberDismissal();
      root.hidden = true;
    });
  root.hidden = false;
}
