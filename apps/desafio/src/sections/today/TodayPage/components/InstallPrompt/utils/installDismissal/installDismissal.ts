const DAY_MS = 24 * 60 * 60 * 1000;
/** How long a closed install suggestion stays closed. */
export const INSTALL_DISMISSAL_DAYS = 30;

/** Whether a dismissal stored at `storedAt` (ms since epoch, as text) still hides the suggestion. */
export function isInstallDismissed(
  storedAt: string | null,
  now: number
): boolean {
  if (!storedAt) return false;
  const dismissedAt = Number(storedAt);
  if (!Number.isFinite(dismissedAt)) return false;
  return now - dismissedAt < INSTALL_DISMISSAL_DAYS * DAY_MS;
}
