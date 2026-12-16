import type { AdminContextDto } from '@ancla/contracts';
import { loadAdminContext } from 'src/scripts/challengeApi';
import type { AdminMessages, PanelContext } from '../types';
import { renderFairPlay } from './panels/renderFairPlay';
import { renderPenalties } from './panels/renderPenalties';
import { renderRanking } from './panels/renderRanking';
import { renderTeam } from './panels/renderTeam';

type Panel = 'ranking' | 'penalties' | 'fairPlay' | 'team';
type Renderer = (panel: HTMLElement, context: PanelContext) => Promise<void>;

const RENDERERS: Record<Panel, Renderer> = {
  ranking: renderRanking,
  penalties: renderPenalties,
  fairPlay: renderFairPlay,
  team: renderTeam,
};

/**
 * The in-app administration (plan 1.15). The server decides who may see what on every call; this
 * screen only draws what it answers, and sends away anyone who administers nothing.
 */
export function initAdminPage(root: HTMLElement): void {
  const messages = JSON.parse(root.dataset.messages ?? '{}') as AdminMessages;
  const locale = root.dataset.locale ?? 'es';
  const part = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector);
  const panelElement = part('[data-admin-panel]');
  const notice = part('[data-admin-notice]');
  const selector = part<HTMLSelectElement>('[data-admin-church]');
  const selectorField = part('[data-admin-church-field]');
  const tabs = [
    ...root.querySelectorAll<HTMLButtonElement>('[data-admin-tab]'),
  ];
  let admin: AdminContextDto | null = null;
  let current: Panel = 'ranking';
  // Only the latest choice may paint: a slow answer must not overwrite a newer one.
  let requestId = 0;

  const notify = (text: string, isError = false) => {
    if (!notice) return;
    notice.textContent = text;
    notice.hidden = false;
    notice.dataset.error = String(isError);
  };

  async function show(panel: Panel): Promise<void> {
    if (!admin || !panelElement) return;
    current = panel;
    for (const tab of tabs) {
      const selected = tab.dataset.adminTab === panel;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    if (notice) notice.hidden = true;
    const mine = ++requestId;
    const fresh = document.createElement('div');
    try {
      await RENDERERS[panel](fresh, {
        messages,
        locale,
        admin,
        churchId: selector?.value || undefined,
        notify,
      });
    } catch {
      fresh.replaceChildren();
      notify(messages.loadError, true);
    }
    if (mine === requestId) panelElement.replaceChildren(...fresh.childNodes);
  }

  async function start(): Promise<void> {
    admin = await loadAdminContext().catch(() => null);
    const forbidden = part('[data-admin-forbidden]');
    const content = part('[data-admin-content]');
    if (!admin) {
      if (forbidden) forbidden.hidden = false;
      return;
    }
    if (content) content.hidden = false;
    if (selector && admin.churches.length > 1) {
      selector.append(new Option(messages.allChurches, ''));
      for (const church of admin.churches)
        selector.append(new Option(church.name, church.id));
      if (selectorField) selectorField.hidden = false;
    }
    await show(current);
  }

  for (const tab of tabs) {
    tab.addEventListener(
      'click',
      () => void show(tab.dataset.adminTab as Panel)
    );
  }
  selector?.addEventListener('change', () => void show(current));
  void start();
}
