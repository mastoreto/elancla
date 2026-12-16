import {
  ChallengeApiError,
  joinChurch,
  previewChurch,
} from 'src/scripts/challengeApi';
import { announceParticipantChanged } from 'src/scripts/participantEvents';
import { fillTemplate } from 'src/utils/fillTemplate';
import {
  type ChurchErrorMessages,
  churchErrorMessage,
} from '../../utils/churchErrorMessage';

interface JoinMessages extends ChurchErrorMessages {
  join: string;
  joined: string;
}

const NOT_FOUND = 404;

/** Shows the church behind the invitation link and joins it on a tap (no account needed). */
export function initJoinChurch(root: HTMLElement): void {
  const code = root.dataset.code ?? '';
  const messages = JSON.parse(root.dataset.messages ?? '{}') as JoinMessages;
  const part = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector);
  const name = part('[data-church-name]');
  const button = part<HTMLButtonElement>('[data-church-join]');
  const status = part('[data-church-status]');
  const error = part('[data-church-error]');

  const show = (element: HTMLElement | null, text: string | null) => {
    if (!element) return;
    element.textContent = text ?? '';
    element.hidden = text === null;
  };

  async function load(): Promise<void> {
    if (!code) return;
    try {
      const church = await previewChurch(code);
      if (!church) return show(error, messages.notFound);
      show(name, `${church.name} · ${church.city}`);
      show(button, fillTemplate(messages.join, { name: church.name }));
    } catch (cause) {
      const missing =
        cause instanceof ChallengeApiError && cause.status === NOT_FOUND;
      show(
        error,
        missing ? messages.notFound : churchErrorMessage(cause, messages)
      );
    }
  }

  button?.addEventListener('click', async () => {
    show(error, null);
    button.disabled = true;
    try {
      const me = await joinChurch(code);
      show(
        status,
        fillTemplate(messages.joined, { name: me?.church?.name ?? '' })
      );
      show(button, null);
      announceParticipantChanged();
    } catch (cause) {
      show(error, churchErrorMessage(cause, messages));
      button.disabled = false;
    }
  });

  void load();
}
