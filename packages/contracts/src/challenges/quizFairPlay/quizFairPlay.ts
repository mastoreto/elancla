/*
 * The pure rules of "do not leave the quiz" (plan 1.14), shared by the site and the Android app so
 * both count a leave the same way. No dependencies: the app imports this file directly.
 */

/** Time a participant has to finish a quiz once it starts. */
export const QUIZ_TIME_LIMIT_SECONDS = 600;
/** A change away from the quiz shorter than this is not a leave (flickering focus). */
export const QUIZ_LEAVE_MIN_AWAY_MS = 1000;

export interface LeaveTracker {
  /** The quiz lost the participant's attention (hidden tab, lost focus, app in the background). */
  markAway(at: number): void;
  /**
   * The participant is back. `true` when the absence counts as a leave: it lasted at least the
   * minimum and had not been counted yet. Several signals of the same absence (blur and
   * visibilitychange) count once.
   */
  markBack(at: number): boolean;
  isAway(): boolean;
}

export function createLeaveTracker(
  minAwayMs: number = QUIZ_LEAVE_MIN_AWAY_MS,
): LeaveTracker {
  let awaySince: number | null = null;
  return {
    markAway(at) {
      if (awaySince === null) awaySince = at;
    },
    markBack(at) {
      if (awaySince === null) return false;
      const awayMs = at - awaySince;
      awaySince = null;
      return awayMs >= minAwayMs;
    },
    isAway: () => awaySince !== null,
  };
}

const DOT_DECIMAL_LOCALES = new Set(["en"]);

/**
 * Points as the screens show them: whole numbers plain, halves with one decimal ("7,5"). Built by
 * hand: Hermes (the app's engine) does not ship every `Intl` API.
 */
export function formatPoints(points: number, locale: string): string {
  const text = Number.isInteger(points) ? String(points) : points.toFixed(1);
  return DOT_DECIMAL_LOCALES.has(locale) ? text : text.replace(".", ",");
}

const SECONDS_PER_MINUTE = 60;

/** `m:ss` for the time left in a quiz; never negative. */
export function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  const rest = String(seconds % SECONDS_PER_MINUTE).padStart(2, "0");
  return `${minutes}:${rest}`;
}
