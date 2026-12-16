import { loadFairPlay, saveFairPlay } from 'src/scripts/challengeApi';
import { fillTemplate } from 'src/utils/fillTemplate';
import { churchStyles } from '../../../styles/churchStyles';
import { adminStyles } from '../../styles/adminStyles';
import type { PanelContext } from '../../types';
import { append, h } from '../dom';

const LOCALES = ['es', 'en', 'pt'] as const;

/**
 * The fair-play message of a church: on or off and its text in each language. Blank = the default
 * text of the apps. Turning it off only hides the notice: the quiz rules still apply.
 */
export async function renderFairPlay(
  panel: HTMLElement,
  context: PanelContext
): Promise<void> {
  const { messages } = context;
  const churchId = context.churchId ?? context.admin.churches[0]?.id;
  panel.replaceChildren();
  if (!churchId) return;
  const settings = await loadFairPlay(churchId);
  if (!settings) return;

  const form = h('form', churchStyles.stack);
  const toggleRow = h('label', adminStyles.switchRow);
  const toggle = h('input', '');
  toggle.type = 'checkbox';
  toggle.checked = settings.enabled;
  toggle.name = 'enabled';
  append(toggleRow, toggle, h('span', '', messages.fairPlayEnabled));
  const areas = LOCALES.map((locale) => {
    const field = h('label', churchStyles.field);
    const area = h('textarea', churchStyles.textarea);
    area.name = locale;
    area.maxLength = 600;
    area.placeholder = messages.fairPlayPlaceholder;
    area.value = settings.messages[locale] ?? '';
    append(
      field,
      h(
        'span',
        churchStyles.label,
        fillTemplate(messages.fairPlayMessage, {
          language: messages.languageNames[locale] ?? locale,
        })
      ),
      area
    );
    return { locale, field, area };
  });
  const save = h('button', churchStyles.primary, messages.save);
  save.type = 'submit';
  append(
    form,
    toggleRow,
    h('p', churchStyles.note, messages.fairPlayHelp),
    ...areas.map((entry) => entry.field),
    save
  );
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    save.disabled = true;
    try {
      await saveFairPlay(churchId, {
        enabled: toggle.checked,
        messages: Object.fromEntries(
          areas.map((entry) => [entry.locale, entry.area.value.trim()])
        ),
      });
      context.notify(messages.saved);
    } catch {
      context.notify(messages.genericError, true);
    } finally {
      save.disabled = false;
    }
  });
  panel.append(form);
}
