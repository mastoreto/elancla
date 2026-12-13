import { ChallengeApiError, deleteMe } from 'src/scripts/challengeApi';
import { announceParticipantChanged } from 'src/scripts/participantEvents';
import { currentPushSubscription } from '../../../scripts/pushRegistration';

interface DeleteMessages {
  deleteConfirm: string;
  deleted: string;
  genericError: string;
}

const NOT_STARTED = 401;

/** Erases the participant with everything they did (Ley 18.331), from their own browser. */
export function initDeleteDataCard(root: HTMLElement): void {
  const messages = JSON.parse(root.dataset.messages ?? '{}') as DeleteMessages;
  const button = root.querySelector<HTMLButtonElement>('[data-delete-data]');
  const status = root.querySelector<HTMLElement>('[data-delete-status]');

  const say = (text: string) => {
    if (!status) return;
    status.textContent = text;
    status.hidden = false;
  };

  button?.addEventListener('click', async () => {
    if (!window.confirm(messages.deleteConfirm)) return;
    button.disabled = true;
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
    } catch {
      say(messages.genericError);
    } finally {
      button.disabled = false;
    }
  });
}
