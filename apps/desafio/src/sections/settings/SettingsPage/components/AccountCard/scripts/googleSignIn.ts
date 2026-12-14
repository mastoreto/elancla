import { startGoogleSignIn } from 'src/scripts/challengeApi';

/*
 * "Continue with Google" for the web, with no Google code in the page: the button asks the site for
 * the Google page, the browser goes there, and Google sends it back to the site's callback, which
 * returns here with `?google=ok` or `?google=error`.
 */

const RESULT_PARAM = 'google';
const SERVICE_UNAVAILABLE = 503;

interface GoogleSignInMessages {
  googleError: string;
  googleUnavailable: string;
}

interface GoogleSignInOptions {
  root: HTMLElement;
  locale: string;
  messages: GoogleSignInMessages;
  showError: (text: string | null) => void;
  /** The text for a failed call (it knows the shared cases, like too many attempts). */
  describeFailure: (cause: unknown, fallback: string) => string;
  /** The page came back signed in: the other cards must reload the participant. */
  onSignedIn: () => void;
}

const statusOf = (cause: unknown): number | null =>
  typeof cause === 'object' && cause !== null && 'status' in cause
    ? Number(cause.status)
    : null;

/** Reads how the trip to Google went and takes it out of the address, so a reload is clean. */
function takeResult(): string | null {
  const url = new URL(window.location.href);
  const result = url.searchParams.get(RESULT_PARAM);
  if (result === null) return null;
  url.searchParams.delete(RESULT_PARAM);
  history.replaceState(history.state, '', url);
  return result;
}

/** Wires the button and shows the result of a sign-in that just came back. */
export function initGoogleSignIn(options: GoogleSignInOptions): void {
  const { root, locale, messages, showError } = options;
  const block = root.querySelector<HTMLElement>('[data-google-block]');
  const button = root.querySelector<HTMLButtonElement>('[data-google-button]');

  button?.addEventListener('click', async () => {
    showError(null);
    button.disabled = true;
    try {
      window.location.assign(await startGoogleSignIn(locale));
    } catch (cause) {
      button.disabled = false;
      // Google sign-in is off on the server: only the email is left to offer.
      const isOff = statusOf(cause) === SERVICE_UNAVAILABLE;
      if (isOff && block) block.hidden = true;
      showError(
        isOff
          ? messages.googleUnavailable
          : options.describeFailure(cause, messages.googleError)
      );
    }
  });

  // A page restored from the back/forward cache after leaving for Google keeps the button usable.
  window.addEventListener('pageshow', () => {
    if (button) button.disabled = false;
  });

  const result = takeResult();
  if (result === 'ok') options.onSignedIn();
  else if (result !== null) showError(messages.googleError);
}
