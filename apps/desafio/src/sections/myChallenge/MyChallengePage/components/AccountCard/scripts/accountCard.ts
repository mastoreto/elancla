import {
  ChallengeApiError,
  loadMe,
  requestEmailCode,
  signInWithGoogle,
  verifyEmailCode,
} from 'src/scripts/challengeApi';
import {
  announceParticipantChanged,
  PARTICIPANT_CHANGED_EVENT,
} from 'src/scripts/participantEvents';
import { renderGoogleButton } from './googleSignIn';

interface AccountMessages {
  registeredAs: string;
  codeSent: string;
  invalidCode: string;
  tooManyAttempts: string;
  genericError: string;
  googleError: string;
}

const TOO_MANY_REQUESTS = 429;

const fill = (template: string, values: Record<string, string>): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);

/** Optional sign-up (D-62): an email and a 6-digit code, no password. */
export function initAccountCard(root: HTMLElement): void {
  const locale = root.dataset.locale ?? 'es';
  const messages = JSON.parse(root.dataset.messages ?? '{}') as AccountMessages;
  const emailStep = root.querySelector<HTMLFormElement>('[data-email-step]');
  const codeStep = root.querySelector<HTMLFormElement>('[data-code-step]');
  const registered = root.querySelector<HTMLElement>('[data-registered]');
  const error = root.querySelector<HTMLElement>('[data-account-error]');
  const googleBlock = root.querySelector<HTMLElement>('[data-google-block]');
  const googleSlot = root.querySelector<HTMLElement>('[data-google-slot]');
  const googleClientId = root.dataset.googleClientId ?? '';
  let email = '';

  const showError = (text: string | null) => {
    if (!error) return;
    error.textContent = text ?? '';
    error.hidden = text === null;
  };
  const failure = (cause: unknown, fallback: string) =>
    cause instanceof ChallengeApiError && cause.status === TOO_MANY_REQUESTS
      ? messages.tooManyAttempts
      : fallback;

  async function refresh(): Promise<void> {
    const me = await loadMe().catch(() => null);
    const isRegistered = Boolean(me?.registered && me.email);
    if (registered) {
      registered.textContent = isRegistered
        ? fill(messages.registeredAs, { email: me?.email ?? '' })
        : '';
      registered.hidden = !isRegistered;
    }
    if (emailStep) emailStep.hidden = isRegistered;
    if (codeStep && isRegistered) codeStep.hidden = true;
  }

  emailStep?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(emailStep);
    email = String(data.get('email') ?? '').trim();
    showError(null);
    try {
      await requestEmailCode(
        email,
        String(data.get('displayName') ?? '').trim(),
        locale
      );
      emailStep.hidden = true;
      if (codeStep) codeStep.hidden = false;
      const sent = codeStep?.querySelector<HTMLElement>('[data-code-sent]');
      if (sent) sent.textContent = fill(messages.codeSent, { email });
      codeStep?.querySelector<HTMLInputElement>('input')?.focus();
    } catch (cause) {
      showError(failure(cause, messages.genericError));
    }
  });

  codeStep?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = String(new FormData(codeStep).get('code') ?? '').trim();
    showError(null);
    try {
      await verifyEmailCode(email, code, locale);
      announceParticipantChanged();
    } catch (cause) {
      showError(failure(cause, messages.invalidCode));
    }
  });

  async function showGoogleButton(): Promise<void> {
    if (!googleBlock || !googleSlot || !googleClientId) return;
    const drawn = await renderGoogleButton({
      clientId: googleClientId,
      locale,
      slot: googleSlot,
      onCredential: async (idToken) => {
        showError(null);
        try {
          await signInWithGoogle(idToken, locale);
          announceParticipantChanged();
        } catch (cause) {
          showError(failure(cause, messages.googleError));
        }
      },
    });
    googleBlock.hidden = !drawn;
  }

  void refresh();
  void showGoogleButton();
  window.addEventListener(PARTICIPANT_CHANGED_EVENT, () => void refresh());
}
