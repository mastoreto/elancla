import { ChallengeApiError, deleteMe } from 'src/scripts/challengeApi';
import { announceParticipantChanged } from 'src/scripts/participantEvents';
import { currentPushSubscription } from 'src/sections/settings/scripts/pushRegistration';
import { isDeleteConfirmation } from 'src/utils/isDeleteConfirmation';

interface DeleteMessages {
  confirmWord: string;
  deleted: string;
  genericError: string;
}

type DeleteStep = 'start' | 'warning' | 'confirm';

const NOT_STARTED = 401;

/**
 * Erases the participant with everything they did (Ley 18.331), from their own browser.
 * Two deliberate steps: read what is lost, then type the confirmation word.
 */
export function initDeleteDataCard(root: HTMLElement): void {
  const messages = JSON.parse(root.dataset.messages ?? '{}') as DeleteMessages;
  const status = root.querySelector<HTMLElement>('[data-delete-status]');
  const input = root.querySelector<HTMLInputElement>('[data-delete-input]');
  const confirmButton = root.querySelector<HTMLButtonElement>(
    '[data-delete-confirm]'
  );

  const showStep = (step: DeleteStep) => {
    for (const panel of root.querySelectorAll<HTMLElement>(
      '[data-delete-step]'
    ))
      panel.hidden = panel.dataset.deleteStep !== step;
    if (input) input.value = '';
    if (confirmButton) confirmButton.disabled = true;
    if (step === 'confirm') input?.focus();
  };

  const say = (text: string) => {
    if (!status) return;
    status.textContent = text;
    status.hidden = false;
  };

  root
    .querySelector('[data-delete-open]')
    ?.addEventListener('click', () => showStep('warning'));
  root
    .querySelector('[data-delete-continue]')
    ?.addEventListener('click', () => showStep('confirm'));
  for (const cancel of root.querySelectorAll('[data-delete-cancel]'))
    cancel.addEventListener('click', () => showStep('start'));

  input?.addEventListener('input', () => {
    if (confirmButton)
      confirmButton.disabled = !isDeleteConfirmation(
        input.value,
        messages.confirmWord
      );
  });

  confirmButton?.addEventListener('click', async () => {
    if (!input || !isDeleteConfirmation(input.value, messages.confirmWord))
      return;
    confirmButton.disabled = true;
    try {
      // Nobody has data before their first reading: that is already "deleted".
      await deleteMe().catch((cause: unknown) => {
        if (
          !(cause instanceof ChallengeApiError && cause.status === NOT_STARTED)
        )
          throw cause;
      });
      await (await currentPushSubscription())?.unsubscribe();
      say(messages.deleted);
      announceParticipantChanged();
      showStep('start');
    } catch {
      say(messages.genericError);
      confirmButton.disabled = false;
    }
  });
}
