// Site-wide announcements modal: opens the first announcement the visitor has not closed, one per
// visit, and remembers the closed ones in the browser (no cookie, nothing is sent to the server).
import { pickAnnouncementToShow, pruneDismissed } from '../utils';

const DISMISSED_KEY = 'ancla:announcements:dismissed';
// One modal per visit (D-58): once one opened in this tab, the next waits for another visit.
const SHOWN_THIS_VISIT_KEY = 'ancla:announcements:shown';

function shownThisVisit(): boolean {
  try {
    return sessionStorage.getItem(SHOWN_THIS_VISIT_KEY) === '1';
  } catch {
    return false;
  }
}

function markShownThisVisit(): void {
  try {
    sessionStorage.setItem(SHOWN_THIS_VISIT_KEY, '1');
  } catch {
    // Storage blocked: the next pending one may show on the next page.
  }
}
const LOADER_POLL_MS = 500;
const LOADER_MAX_ATTEMPTS = 20; // ~10 s, like the live popup

function readDismissed(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    // Storage blocked or corrupt: show the announcements as if none was closed.
    return [];
  }
}

function writeDismissed(ids: string[]): void {
  try {
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(ids));
  } catch {
    // Storage blocked: it may show again on the next page.
  }
}

function isLoaderRunning(): boolean {
  const root = document.documentElement;
  return (
    root.classList.contains('site-loader-pending') ||
    root.classList.contains('site-loader-lock')
  );
}

function bindDialog(dialog: HTMLDialogElement): void {
  if (dialog.dataset.bound) return;
  dialog.dataset.bound = 'true';
  dialog.addEventListener('close', () => {
    // `close` also fires on Escape and on the action button, so every way out is remembered.
    const id = dialog.dataset.announcementId;
    if (!id) return;
    writeDismissed([...new Set([...readDismissed(), id])]);
  });
  dialog.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    // Backdrop click (the target is the dialog itself) or any close control, links included.
    if (target === dialog || target.closest('[data-announcement-close]')) {
      dialog.close();
    }
  });
}

function openFirstPending(attempt = 0): void {
  const dialogs = [
    ...document.querySelectorAll<HTMLDialogElement>('[data-announcement-id]'),
  ];
  if (dialogs.length === 0) return;
  dialogs.forEach(bindDialog);

  const currentIds = dialogs.map(
    (dialog) => dialog.dataset.announcementId ?? ''
  );
  const dismissed = pruneDismissed(readDismissed(), currentIds);
  writeDismissed(dismissed);
  if (shownThisVisit()) return;
  const id = pickAnnouncementToShow(currentIds, dismissed);
  const dialog = dialogs.find((item) => item.dataset.announcementId === id);
  if (!dialog) return;

  // The live popup wins: never stack a second modal on top of it.
  if (document.querySelector('dialog[open]')) return;
  if (isLoaderRunning()) {
    if (attempt < LOADER_MAX_ATTEMPTS) {
      window.setTimeout(() => {
        if (dialog.isConnected) openFirstPending(attempt + 1);
      }, LOADER_POLL_MS);
    }
    return;
  }
  dialog.hidden = false;
  dialog.showModal();
  markShownThisVisit();
}

export function initAnnouncements(): void {
  openFirstPending();
}
