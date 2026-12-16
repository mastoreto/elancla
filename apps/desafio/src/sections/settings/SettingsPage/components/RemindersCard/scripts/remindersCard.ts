import {
  deletePushSubscription,
  loadPushPublicKey,
  loadReminderSettings,
  savePushSubscription,
  saveReminderSettings,
} from 'src/scripts/challengeApi';
import {
  currentPushSubscription,
  needsHomeScreenInstall,
  subscribeToPush,
  supportsPush,
} from 'src/sections/settings/scripts/pushRegistration';
import { base64UrlToBytes } from 'src/utils/base64UrlToBytes';
import { fillTemplate } from 'src/utils/fillTemplate';
import {
  activeTimes,
  addReminder,
  newReminder,
  type ReminderSettings,
  removeReminder,
  updateReminder,
} from './remindersList';

interface ReminderMessages {
  remindersActive: string;
  remindersOffState: string;
  remindersUnsupported: string;
  remindersIos: string;
  remindersDenied: string;
  remindersUnavailable: string;
  genericError: string;
  reminderItem: string;
}

/** Web Push reminders (D-64): up to three, each with hour, minutes and its own switch, plus the release notice. */
export function initRemindersCard(root: HTMLElement): void {
  const locale = root.dataset.locale ?? 'es';
  const max = Number(root.dataset.max);
  const defaultHour = Number(root.dataset.defaultHour);
  const messages = JSON.parse(
    root.dataset.messages ?? '{}'
  ) as ReminderMessages;
  const list = root.querySelector<HTMLElement>('[data-reminder-list]');
  const template = root.querySelector<HTMLTemplateElement>(
    '[data-reminder-template]'
  );
  const addButton = root.querySelector<HTMLButtonElement>(
    '[data-reminder-add]'
  );
  const releaseToggle = root.querySelector<HTMLInputElement>(
    '[data-release-toggle]'
  );
  const status = root.querySelector<HTMLElement>('[data-reminder-status]');
  if (!list || !template) return;

  let settings: ReminderSettings = {
    reminders: [newReminder(crypto.randomUUID(), defaultHour)],
    releaseNotice: false,
  };
  let unavailable = false;

  const say = (text: string) => {
    if (status) status.textContent = text;
  };
  const controls = () =>
    root.querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLButtonElement
    >('input, select, button');
  const setBusy = (busy: boolean) => {
    for (const control of controls()) control.disabled = busy || unavailable;
  };
  const showSummary = () => {
    const times = activeTimes(settings);
    say(
      times
        ? fillTemplate(messages.remindersActive, { times })
        : messages.remindersOffState
    );
  };

  function render(): void {
    list?.replaceChildren();
    settings.reminders.forEach((reminder, index) => {
      const row = template?.content.cloneNode(true) as DocumentFragment;
      const element = row.querySelector<HTMLElement>('[data-reminder-row]');
      if (!element) return;
      element.dataset.id = reminder.id;
      const title = element.querySelector('[data-reminder-title]');
      if (title)
        title.textContent = fillTemplate(messages.reminderItem, {
          n: index + 1,
        });
      const toggle = element.querySelector<HTMLInputElement>(
        '[data-reminder-toggle]'
      );
      if (toggle) {
        toggle.checked = reminder.enabled;
        toggle.dataset.testid =
          index === 0
            ? 'my-challenge-reminder'
            : `my-challenge-reminder-${index + 1}`;
      }
      const hour = element.querySelector<HTMLSelectElement>(
        '[data-reminder-hour]'
      );
      if (hour) hour.value = String(reminder.hour);
      const minute = element.querySelector<HTMLSelectElement>(
        '[data-reminder-minute]'
      );
      if (minute) minute.value = String(reminder.minute);
      list?.append(row);
    });
    if (addButton) addButton.hidden = settings.reminders.length >= max;
    if (releaseToggle) releaseToggle.checked = settings.releaseNotice;
    setBusy(false);
  }

  function unavailableForGood(text: string): void {
    unavailable = true;
    settings = {
      reminders: settings.reminders.map((reminder) => ({
        ...reminder,
        enabled: false,
      })),
      releaseNotice: false,
    };
    render();
    say(text);
  }

  /** Subscribes this browser (asking for permission once); `false` when it cannot. */
  async function ensureSubscribed(): Promise<boolean> {
    const key = await loadPushPublicKey();
    if (!key) {
      unavailableForGood(messages.remindersUnavailable);
      return false;
    }
    if (
      Notification.permission !== 'granted' &&
      (await Notification.requestPermission()) !== 'granted'
    ) {
      render();
      say(messages.remindersDenied);
      return false;
    }
    const subscription =
      (await currentPushSubscription()) ??
      (await subscribeToPush(base64UrlToBytes(key)));
    await savePushSubscription(subscription.toJSON(), locale);
    return true;
  }

  async function dropSubscription(): Promise<void> {
    const subscription = await currentPushSubscription();
    if (!subscription) return;
    await deletePushSubscription(subscription.endpoint);
    await subscription.unsubscribe();
  }

  /** Saves the new state; the page goes back to the saved one when it cannot. */
  async function commit(next: ReminderSettings): Promise<void> {
    setBusy(true);
    try {
      const wantsPush =
        next.releaseNotice || next.reminders.some((item) => item.enabled);
      if (wantsPush && !(await ensureSubscribed())) return;
      await saveReminderSettings(next);
      if (!wantsPush) await dropSubscription();
      settings = next;
      render();
      showSummary();
    } catch {
      render();
      say(messages.genericError);
    } finally {
      setBusy(false);
    }
  }

  const idOf = (target: EventTarget | null) =>
    (target as HTMLElement | null)?.closest<HTMLElement>('[data-reminder-row]')
      ?.dataset.id;

  list.addEventListener('change', (event) => {
    const id = idOf(event.target);
    const target = event.target as HTMLInputElement | HTMLSelectElement;
    if (!id) return;
    if (target.matches('[data-reminder-toggle]'))
      void commit(
        updateReminder(settings, id, {
          enabled: (target as HTMLInputElement).checked,
        })
      );
    else if (target.matches('[data-reminder-hour]'))
      void commit(updateReminder(settings, id, { hour: Number(target.value) }));
    else if (target.matches('[data-reminder-minute]'))
      void commit(
        updateReminder(settings, id, { minute: Number(target.value) })
      );
  });
  list.addEventListener('click', (event) => {
    const id = idOf(event.target);
    const button = (event.target as HTMLElement).closest(
      '[data-reminder-remove]'
    );
    if (id && button) void commit(removeReminder(settings, id));
  });
  addButton?.addEventListener('click', () =>
    commit(
      addReminder(settings, newReminder(crypto.randomUUID(), defaultHour), max)
    )
  );
  releaseToggle?.addEventListener('change', () =>
    commit({ ...settings, releaseNotice: releaseToggle.checked })
  );

  render();
  if (!supportsPush()) {
    unavailableForGood(messages.remindersUnsupported);
    return;
  }
  if (needsHomeScreenInstall()) {
    unavailableForGood(messages.remindersIos);
    return;
  }

  setBusy(true);
  void loadReminderSettings()
    .then((saved) => {
      if (saved && (saved.reminders.length > 0 || saved.releaseNotice))
        settings = saved;
      render();
      showSummary();
    })
    .catch(() => {
      render();
    });
}
