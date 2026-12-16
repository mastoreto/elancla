import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { forgivePenalty, loadAdminPenalties } from 'src/scripts/challengeApi';
import { fillTemplate } from 'src/utils/fillTemplate';
import { churchStyles } from '../../../styles/churchStyles';
import { adminStyles } from '../../styles/adminStyles';
import type { PanelContext } from '../../types';
import { append, h } from '../dom';

/** Quizzes with leaves or a flag: who, which day and why, with a way to forgive the leaves. */
export async function renderPenalties(
  panel: HTMLElement,
  context: PanelContext
): Promise<void> {
  const { messages, locale } = context;
  const penalties = await loadAdminPenalties(context.churchId);
  panel.replaceChildren();
  const items = penalties?.items ?? [];
  if (items.length === 0) {
    panel.append(h('p', adminStyles.empty, messages.penaltiesEmpty));
    return;
  }
  for (const item of items) {
    const card = h('article', adminStyles.card);
    const title = h('div', adminStyles.cardTitle);
    append(
      title,
      h(
        'span',
        '',
        `${item.name}${item.churchName ? ` · ${item.churchName}` : ''}`
      ),
      item.forgiven ? h('span', adminStyles.badge, messages.forgiven) : null
    );
    const line = h(
      'p',
      adminStyles.meta,
      fillTemplate(messages.penaltyLine, {
        day: item.day ?? '—',
        leaves: item.leaves,
        points: formatPoints(item.penaltyPoints, locale),
      })
    );
    const flag = item.flagReason
      ? h(
          'p',
          adminStyles.meta,
          fillTemplate(messages.penaltyFlag, {
            reason: messages.flagReasons[item.flagReason] ?? item.flagReason,
          })
        )
      : null;
    const actions = h('div', adminStyles.actions);
    if (!item.forgiven && item.leaves > 0) {
      const button = h('button', churchStyles.secondary, messages.forgive);
      button.type = 'button';
      button.addEventListener('click', async () => {
        button.disabled = true;
        try {
          await forgivePenalty(item.attemptId);
          context.notify(messages.forgiveDone);
          await renderPenalties(panel, context);
        } catch {
          button.disabled = false;
          context.notify(messages.genericError, true);
        }
      });
      actions.append(button);
    }
    append(
      card,
      title,
      line,
      flag,
      actions.childElementCount > 0 ? actions : null
    );
    panel.append(card);
  }
}
