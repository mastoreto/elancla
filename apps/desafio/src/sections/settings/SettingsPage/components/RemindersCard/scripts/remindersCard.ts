import {
  deletePushSubscription,
  loadPushPublicKey,
  savePushSubscription,
} from 'src/scripts/challengeApi';
import {
  currentPushSubscription,
  needsHomeScreenInstall,
  subscribeToPush,
  supportsPush,
} from 'src/sections/settings/scripts/pushRegistration';
import { base64UrlToBytes } from 'src/utils/base64UrlToBytes';
import { fillTemplate } from 'src/utils/fillTemplate';

interface ReminderMessages {
  remindersActive: string;
  remindersOffState: string;
  remindersUnsupported: string;
  remindersIos: string;
  remindersDenied: string;
  remindersUnavailable: string;
  genericError: string;
}

const OTHER = 'other';
const hourLabel = (hour: number) => `${hour}:00`;

/** Daily Web Push reminder at the chosen hour (D-64); the app has its own local ones. */
export function initRemindersCard(root: HTMLElement): void {
  const locale = root.dataset.locale ?? 'es';
  const messages = JSON.parse(
    root.dataset.messages ?? '{}'
  ) as ReminderMessages;
  const toggle = root.querySelector<HTMLInputElement>('[data-reminder-toggle]');
  const hourSelect = root.querySelector<HTMLSelectElement>(
    '[data-reminder-hour]'
  );
  const choices = [
    ...root.querySelectorAll<HTMLButtonElement>('[data-hour-choice]'),
  ];
  const otherHour = root.querySelector<HTMLElement>('[data-other-hour]');
  const status = root.querySelector<HTMLElement>('[data-reminder-status]');
  let active = false;

  const say = (text: string) => {
    if (status) status.textContent = text;
  };
  const hour = () => Number(hourSelect?.value ?? 0);
  const showState = (isActive: boolean) => {
    active = isActive;
    if (toggle) toggle.checked = isActive;
    say(
      isActive
        ? fillTemplate(messages.remindersActive, { hour: hourLabel(hour()) })
        : messages.remindersOffState
    );
  };
  const disable = (text: string) => {
    if (toggle) {
      toggle.disabled = true;
      toggle.checked = false;
      // Stays off for good: no later answer may enable it again.
      toggle.dataset.unavailable = 'true';
    }
    if (hourSelect) hourSelect.disabled = true;
    for (const choice of choices) choice.disabled = true;
    say(text);
  };

  async function turnOn(): Promise<void> {
    const key = await loadPushPublicKey();
    if (!key) return disable(messages.remindersUnavailable);
    if ((await Notification.requestPermission()) !== 'granted') {
      showState(false);
      return say(messages.remindersDenied);
    }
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

  function choose(choice: HTMLButtonElement): void {
    for (const other of choices)
      other.setAttribute('aria-checked', String(other === choice));
    const value = choice.dataset.hourChoice ?? OTHER;
    if (otherHour) otherHour.hidden = value !== OTHER;
    if (value === OTHER) return;
    if (hourSelect) hourSelect.value = value;
    void changeHour().catch(() => say(messages.genericError));
  }

  if (!supportsPush()) {
    disable(messages.remindersUnsupported);
    return;
  }
  if (needsHomeScreenInstall()) {
    disable(messages.remindersIos);
    return;
  }

  toggle?.addEventListener('change', () => {
    toggle.disabled = true;
    (active ? turnOff() : turnOn())
      .catch(() => {
        showState(active);
        say(messages.genericError);
      })
      .finally(() => {
        toggle.disabled = toggle.dataset.unavailable === 'true';
      });
  });
  for (const choice of choices)
    choice.addEventListener('click', () => choose(choice));
  hourSelect?.addEventListener(
    'change',
    () => void changeHour().catch(() => say(messages.genericError))
  );
  void currentPushSubscription()
    .then((subscription) => showState(subscription !== null))
    .catch(() => undefined);
}
