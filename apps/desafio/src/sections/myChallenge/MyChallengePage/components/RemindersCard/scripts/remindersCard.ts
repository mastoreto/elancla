import {
  deletePushSubscription,
  loadPushPublicKey,
  savePushSubscription,
} from 'src/scripts/challengeApi';
import { base64UrlToBytes } from 'src/utils/base64UrlToBytes';
import {
  currentPushSubscription,
  needsHomeScreenInstall,
  subscribeToPush,
  supportsPush,
} from '../../../scripts/pushRegistration';

interface ReminderMessages {
  remindersOn: string;
  remindersOff: string;
  remindersActive: string;
  remindersUnsupported: string;
  remindersIos: string;
  remindersDenied: string;
  remindersUnavailable: string;
  genericError: string;
}

const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

/** Daily Web Push reminder at the chosen hour (D-64); the app has its own local ones. */
export function initRemindersCard(root: HTMLElement): void {
  const locale = root.dataset.locale ?? 'es';
  const messages = JSON.parse(
    root.dataset.messages ?? '{}'
  ) as ReminderMessages;
  const toggle = root.querySelector<HTMLButtonElement>(
    '[data-reminder-toggle]'
  );
  const hourSelect = root.querySelector<HTMLSelectElement>(
    '[data-reminder-hour]'
  );
  const status = root.querySelector<HTMLElement>('[data-reminder-status]');
  let active = false;

  const say = (text: string | null) => {
    if (!status) return;
    status.textContent = text ?? '';
    status.hidden = text === null;
  };
  const hour = () => Number(hourSelect?.value ?? 0);
  const showState = (isActive: boolean) => {
    active = isActive;
    if (toggle)
      toggle.textContent = isActive
        ? messages.remindersOff
        : messages.remindersOn;
    say(
      isActive
        ? messages.remindersActive.replace('{hour}', hourLabel(hour()))
        : null
    );
  };
  const disable = (text: string) => {
    if (toggle) toggle.disabled = true;
    if (hourSelect) hourSelect.disabled = true;
    say(text);
  };

  async function turnOn(): Promise<void> {
    const key = await loadPushPublicKey();
    if (!key) return disable(messages.remindersUnavailable);
    if ((await Notification.requestPermission()) !== 'granted')
      return say(messages.remindersDenied);
    const subscription = await subscribeToPush(base64UrlToBytes(key));
    await savePushSubscription(subscription.toJSON(), hour(), locale);
    showState(true);
  }

  async function turnOff(): Promise<void> {
    const subscription = await currentPushSubscription();
    if (subscription) {
      await deletePushSubscription(subscription.endpoint);
      await subscription.unsubscribe();
    }
    showState(false);
  }

  async function changeHour(): Promise<void> {
    const subscription = await currentPushSubscription();
    if (!active || !subscription) return;
    await savePushSubscription(subscription.toJSON(), hour(), locale);
    showState(true);
  }

  if (!supportsPush()) {
    disable(messages.remindersUnsupported);
    return;
  }
  if (needsHomeScreenInstall()) {
    disable(messages.remindersIos);
    return;
  }

  toggle?.addEventListener('click', () => {
    if (toggle) toggle.disabled = true;
    (active ? turnOff() : turnOn())
      .catch(() => say(messages.genericError))
      .finally(() => {
        if (toggle) toggle.disabled = false;
      });
  });
  hourSelect?.addEventListener(
    'change',
    () => void changeHour().catch(() => say(messages.genericError))
  );
  void currentPushSubscription()
    .then((subscription) => showState(subscription !== null))
    .catch(() => undefined);
}
