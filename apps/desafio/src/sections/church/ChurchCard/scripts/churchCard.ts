import type { ChurchMeDto } from '@ancla/contracts';
import {
  ChallengeApiError,
  createChurch,
  joinChurch,
  leaveChurch,
  loadMe,
  loadMyChurch,
  previewChurch,
} from 'src/scripts/challengeApi';
import {
  announceParticipantChanged,
  PARTICIPANT_CHANGED_EVENT,
} from 'src/scripts/participantEvents';
import { fillTemplate } from 'src/utils/fillTemplate';
import {
  type ChurchErrorMessages,
  churchErrorMessage,
} from '../../utils/churchErrorMessage';

interface ChurchCardMessages extends ChurchErrorMessages {
  yourChurch: string;
  shareText: string;
  copied: string;
  join: string;
  joined: string;
  registered: string;
  left: string;
}

const CODE_PATTERN = /^[A-Za-z2-9]{6}$/;

/** "Tu iglesia" in the settings: the church and its code, joining with a code, or registering one. */
export function initChurchCard(root: HTMLElement): void {
  const messages = JSON.parse(
    root.dataset.messages ?? '{}'
  ) as ChurchCardMessages;
  const joinBase = root.dataset.joinBase ?? '/unirme';
  const part = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector);
  const view = part('[data-church-view]');
  const none = part('[data-church-none]');
  const status = part('[data-church-status]');
  const error = part('[data-church-error]');
  const codeForm = part<HTMLFormElement>('[data-church-code-form]');
  const preview = part('[data-church-preview]');
  const joinButton = part<HTMLButtonElement>('[data-church-join]');
  const registerForm = part<HTMLFormElement>('[data-church-register-form]');
  const needsAccount = part('[data-church-needs-account]');
  let code = '';

  const show = (element: HTMLElement | null, text: string | null) => {
    if (!element) return;
    element.textContent = text ?? '';
    element.hidden = text === null;
  };
  const say = (text: string | null) => show(status, text);
  const fail = (text: string | null) => show(error, text);

  function paint(me: ChurchMeDto | null, registered: boolean): void {
    const church = me?.church ?? null;
    if (view) view.hidden = church === null;
    if (none) none.hidden = church !== null;
    if (church) {
      show(
        part('[data-church-name]'),
        fillTemplate(messages.yourChurch, {
          name: church.name,
          city: church.city,
        })
      );
      show(part('[data-church-code]'), church.code);
    }
    const adminLink = part('[data-church-admin-link]');
    if (adminLink) adminLink.hidden = !me?.adminRole;
    if (needsAccount) needsAccount.hidden = registered;
  }

  // The kill switch (CHALLENGE_CHURCHES_ENABLED) answers 404: the whole section disappears.
  const hideSection = () => {
    const section = root.closest('section');
    if (section) section.hidden = true;
    else root.hidden = true;
  };

  async function refresh(): Promise<void> {
    try {
      const [me, profile] = await Promise.all([
        loadMyChurch(),
        loadMe().catch(() => null),
      ]);
      paint(me, Boolean(profile?.registered));
    } catch (cause) {
      if (cause instanceof ChallengeApiError && cause.status === 404)
        hideSection();
    }
  }

  async function lookup(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    fail(null);
    say(null);
    const typed = String(new FormData(codeForm ?? undefined).get('code') ?? '')
      .trim()
      .toUpperCase();
    if (!CODE_PATTERN.test(typed)) return fail(messages.notFound);
    try {
      const church = await previewChurch(typed);
      if (!church) return fail(messages.notFound);
      code = typed;
      show(
        part('[data-church-preview-name]'),
        `${church.name} · ${church.city}`
      );
      if (joinButton)
        joinButton.textContent = fillTemplate(messages.join, {
          name: church.name,
        });
      if (preview) preview.hidden = false;
    } catch (cause) {
      fail(churchErrorMessage(cause, messages));
    }
  }

  async function join(): Promise<void> {
    fail(null);
    try {
      const me = await joinChurch(code);
      if (preview) preview.hidden = true;
      say(fillTemplate(messages.joined, { name: me?.church?.name ?? '' }));
      announceParticipantChanged();
    } catch (cause) {
      fail(churchErrorMessage(cause, messages));
    }
  }

  async function register(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    fail(null);
    const data = new FormData(registerForm ?? undefined);
    const field = (name: string) => String(data.get(name) ?? '').trim();
    try {
      await createChurch({
        name: field('name'),
        country: field('country'),
        city: field('city'),
        address: field('address'),
      });
      registerForm?.reset();
      say(messages.registered);
      announceParticipantChanged();
    } catch (cause) {
      fail(churchErrorMessage(cause, messages));
    }
  }

  async function share(): Promise<void> {
    const me = await loadMyChurch().catch(() => null);
    const church = me?.church;
    if (!church) return;
    const url = `${location.origin}${joinBase}/${church.code}`;
    const text = fillTemplate(messages.shareText, {
      name: church.name,
      code: church.code,
      url,
    });
    if (navigator.share) {
      await navigator.share({ text }).catch(() => undefined);
      return;
    }
    await navigator.clipboard?.writeText(text).catch(() => undefined);
    say(messages.copied);
  }

  async function leave(): Promise<void> {
    fail(null);
    try {
      await leaveChurch();
      say(messages.left);
      announceParticipantChanged();
    } catch (cause) {
      fail(churchErrorMessage(cause, messages));
    }
  }

  codeForm?.addEventListener('submit', (event) => void lookup(event));
  joinButton?.addEventListener('click', () => void join());
  registerForm?.addEventListener('submit', (event) => void register(event));
  part('[data-church-share]')?.addEventListener('click', () => void share());
  part('[data-church-leave]')?.addEventListener('click', () => void leave());
  window.addEventListener(PARTICIPANT_CHANGED_EVENT, () => void refresh());
  void refresh();
}
