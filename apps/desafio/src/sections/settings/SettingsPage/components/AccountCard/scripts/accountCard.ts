import {
  ChallengeApiError,
  loadMe,
  requestEmailCode,
  signInWithGoogle,
  updateDisplayName,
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
  nameSaved: string;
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
  const registeredView = root.querySelector<HTMLElement>(
    '[data-registered-view]'
  );
  const signupView = root.querySelector<HTMLElement>('[data-signup-view]');
  const nameEdit = root.querySelector<HTMLButtonElement>('[data-name-edit]');
  const nameForm = root.querySelector<HTMLFormElement>('[data-name-form]');
  const nameStatus = root.querySelector<HTMLElement>('[data-name-status]');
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

  const setText = (selector: string, text: string) => {
    const element = root.querySelector<HTMLElement>(selector);
    if (element) element.textContent = text;
  };

  async function refresh(): Promise<void> {
    const me = await loadMe().catch(() => null);
    const isRegistered = Boolean(me?.registered && me.email);
    const meEmail = me?.email ?? '';
    const name = me?.displayName || meEmail.split('@')[0] || '';
    if (registered)
      registered.textContent = isRegistered
        ? fill(messages.registeredAs, { email: meEmail })
        : '';
    setText('[data-account-name]', name);
    setText('[data-account-initial]', name.charAt(0).toLocaleUpperCase());
    const nameInput = nameForm?.querySelector<HTMLInputElement>('input');
    if (nameInput) nameInput.value = me?.displayName ?? '';
    if (registeredView) registeredView.hidden = !isRegistered;
    if (signupView) signupView.hidden = isRegistered;
    if (!isRegistered && nameForm) nameForm.hidden = true;
    if (codeStep && isRegistered) codeStep.hidden = true;
    if (emailStep && isRegistered) emailStep.hidden = false;
  }

  nameEdit?.addEventListener('click', () => {
    if (!nameForm) return;
    nameForm.hidden = !nameForm.hidden;
    nameEdit.setAttribute('aria-expanded', String(!nameForm.hidden));
    if (!nameForm.hidden) nameForm.querySelector('input')?.focus();
  });

  nameForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const value = String(
      new FormData(nameForm).get('displayName') ?? ''
    ).trim();
    showError(null);
    try {
      await updateDisplayName(value || null);
      nameForm.hidden = true;
      nameEdit?.setAttribute('aria-expanded', 'false');
      if (nameStatus) {
        nameStatus.textContent = messages.nameSaved;
        nameStatus.hidden = false;
      }
      announceParticipantChanged();
    } catch (cause) {
      showError(failure(cause, messages.genericError));
    }
  });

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
