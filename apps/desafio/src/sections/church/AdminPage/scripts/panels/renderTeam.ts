import {
  addAdmin,
  ChallengeApiError,
  loadAdmins,
  removeAdmin,
} from 'src/scripts/challengeApi';
import { fillTemplate } from 'src/utils/fillTemplate';
import { churchStyles } from '../../../styles/churchStyles';
import { adminStyles } from '../../styles/adminStyles';
import type { PanelContext } from '../../types';
import { append, h } from '../dom';

const NOT_FOUND = 404;
const BAD_REQUEST = 400;

/** The administrators the caller can manage, and a form to add one by the email of a member. */
export async function renderTeam(
  panel: HTMLElement,
  context: PanelContext
): Promise<void> {
  const { messages, admin } = context;
  const team = await loadAdmins();
  panel.replaceChildren();
  const items = team?.items ?? [];
  if (items.length === 0)
    panel.append(h('p', adminStyles.empty, messages.teamEmpty));
  for (const item of items) {
    const card = h('article', adminStyles.card);
    const role =
      item.role === 'challenge'
        ? messages.teamRoleChallenge
        : fillTemplate(messages.teamRoleChurch, {
            church: item.churchName ?? '',
          });
    const title = h('div', adminStyles.cardTitle);
    const remove = h('button', churchStyles.secondary, messages.remove);
    remove.type = 'button';
    remove.addEventListener('click', async () => {
      remove.disabled = true;
      try {
        await removeAdmin(item.participantId);
        context.notify(messages.removed);
        await renderTeam(panel, context);
      } catch {
        remove.disabled = false;
        context.notify(messages.genericError, true);
      }
    });
    append(title, h('span', '', item.name), remove);
    append(card, title, h('p', adminStyles.meta, role));
    panel.append(card);
  }

  const form = h('form', churchStyles.stack);
  const email = h('input', churchStyles.input);
  email.type = 'email';
  email.name = 'email';
  email.required = true;
  email.autocomplete = 'off';
  const field = h('label', churchStyles.field);
  append(field, h('span', churchStyles.label, messages.addAdminLabel), email);
  form.append(field, h('p', churchStyles.note, messages.addAdminHelp));
  // A Challenge Admin picks the church (or the whole challenge); a church admin has only theirs.
  let churchSelect: HTMLSelectElement | null = null;
  if (admin.role === 'challenge') {
    churchSelect = h('select', churchStyles.input);
    churchSelect.name = 'churchId';
    churchSelect.append(new Option(messages.addAdminAll, ''));
    for (const church of admin.churches)
      churchSelect.append(new Option(church.name, church.id));
    const selectField = h('label', churchStyles.field);
    append(
      selectField,
      h('span', churchStyles.label, messages.addAdminChurch),
      churchSelect
    );
    form.append(selectField);
  }
  const submit = h('button', churchStyles.primary, messages.add);
  submit.type = 'submit';
  form.append(submit);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    submit.disabled = true;
    try {
      const churchId = churchSelect?.value;
      await addAdmin({
        email: email.value.trim(),
        ...(churchId ? { churchId } : {}),
      });
      email.value = '';
      context.notify(messages.added);
      await renderTeam(panel, context);
    } catch (cause) {
      const status = cause instanceof ChallengeApiError ? cause.status : 0;
      context.notify(
        status === NOT_FOUND
          ? messages.addNotFound
          : status === BAD_REQUEST
            ? messages.addNotMember
            : messages.genericError,
        true
      );
    } finally {
      submit.disabled = false;
    }
  });
  panel.append(form);
}
