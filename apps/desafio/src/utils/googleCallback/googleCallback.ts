import { type Locale, localizePath } from 'src/i18n';

/*
 * Where the browser goes after Google sent it back to the site (the callback of the server-side
 * "Continue with Google"). Pure decisions: the endpoint only does the calls they ask for.
 */

/** The page with the account card, where the web sign-in starts and ends. */
export const SETTINGS_PATH = '/configuracion';
/** The query parameter the account card reads on load. */
export const GOOGLE_RESULT_PARAM = 'google';
/** The Android app's own link (D-65): it finishes the sign-in itself, with its secret. */
const APP_RETURN_URL = 'desafio://cuenta';
const APP_CANCELLED = 'cancelled';

export type GoogleOutcome = 'ok' | 'error';

/** The answer of the API's exchange: where to return and the proof of the email, if any. */
export interface GoogleExchange {
  target: 'app' | 'web';
  handoff: string | null;
}

export type GoogleCallbackPlan =
  /** Nothing left to do here: send the browser away. */
  | { kind: 'redirect'; location: string }
  /** Settle the proof on the visitor's participant, then return to the settings page. */
  | { kind: 'finish'; handoff: string };

/** The exchange answer when it has the expected shape; anything else counts as a failure. */
export function parseGoogleExchange(data: unknown): GoogleExchange | null {
  if (typeof data !== 'object' || data === null) return null;
  const { target, handoff } = data as Record<string, unknown>;
  if (target !== 'app' && target !== 'web') return null;
  if (handoff !== null && (typeof handoff !== 'string' || handoff === ''))
    return null;
  return { target, handoff };
}

/** The settings page of a language, saying how the sign-in went. */
export function googleWebReturn(
  locale: Locale,
  outcome: GoogleOutcome
): string {
  return `${localizePath(SETTINGS_PATH, locale)}?${GOOGLE_RESULT_PARAM}=${outcome}`;
}

/** The app's link, with the proof or the reason there is none. */
export function googleAppReturn(handoff: string | null): string {
  return handoff === null
    ? `${APP_RETURN_URL}?google_error=${APP_CANCELLED}`
    : `${APP_RETURN_URL}?google=${encodeURIComponent(handoff)}`;
}

/**
 * What to do with the exchange answer (`null`: it failed, or the state was not ours). Without an
 * answer nothing says the app started it, so the visitor lands on the site.
 */
export function planGoogleCallback(
  exchange: GoogleExchange | null,
  locale: Locale
): GoogleCallbackPlan {
  if (!exchange)
    return { kind: 'redirect', location: googleWebReturn(locale, 'error') };
  if (exchange.target === 'app')
    return { kind: 'redirect', location: googleAppReturn(exchange.handoff) };
  if (exchange.handoff === null)
    return { kind: 'redirect', location: googleWebReturn(locale, 'error') };
  return { kind: 'finish', handoff: exchange.handoff };
}
