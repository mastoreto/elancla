import { loadMe, updateShowNameInRanking } from 'src/scripts/challengeApi';
import {
  announceParticipantChanged,
  PARTICIPANT_CHANGED_EVENT,
} from 'src/scripts/participantEvents';

interface SwitchMessages {
  showNameSaved: string;
  genericError: string;
}

/** Opt-in to show the visitor's own name in the public ranking (off by default). */
export function initRankingNameSwitch(root: HTMLElement): void {
  const messages = JSON.parse(root.dataset.messages ?? '{}') as SwitchMessages;
  const toggle = root.querySelector<HTMLInputElement>('[data-show-name]');
  const status = root.querySelector<HTMLElement>('[data-name-status]');
  if (!toggle) return;

  const say = (text: string | null) => {
    if (!status) return;
    status.textContent = text ?? '';
    status.hidden = text === null;
  };

  async function refresh(): Promise<void> {
    const me = await loadMe().catch(() => null);
    if (toggle) toggle.checked = me?.showNameInRanking ?? false;
  }

  toggle.addEventListener('change', async () => {
    const wanted = toggle.checked;
    toggle.disabled = true;
    say(null);
    try {
      await updateShowNameInRanking(wanted);
      say(messages.showNameSaved);
      // The ranking above shows the name or "Anónimo" right away.
      announceParticipantChanged();
    } catch {
      toggle.checked = !wanted;
      say(messages.genericError);
    } finally {
      toggle.disabled = false;
    }
  });

  void refresh();
  window.addEventListener(PARTICIPANT_CHANGED_EVENT, () => void refresh());
}
