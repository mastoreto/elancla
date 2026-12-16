import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { loadAdminRanking } from 'src/scripts/challengeApi';
import { fillTemplate } from 'src/utils/fillTemplate';
import { adminStyles } from '../../styles/adminStyles';
import type { PanelContext } from '../../types';
import { append, h } from '../dom';

/** The detailed ranking: points, quizzes, leaves, last visit and the points of each day. */
export async function renderRanking(
  panel: HTMLElement,
  context: PanelContext
): Promise<void> {
  const { messages, locale } = context;
  const ranking = await loadAdminRanking(context.churchId);
  panel.replaceChildren();
  const rows = ranking?.items ?? [];
  if (rows.length === 0) {
    panel.append(h('p', adminStyles.empty, messages.rankingEmpty));
    return;
  }
  const dateFormat = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  for (const row of rows) {
    const card = h('article', adminStyles.card);
    const title = h('div', adminStyles.cardTitle);
    append(
      title,
      h(
        'span',
        '',
        `${row.position}. ${row.name}${row.churchName ? ` · ${row.churchName}` : ''}`
      ),
      h(
        'span',
        adminStyles.points,
        fillTemplate(messages.pointsShort, {
          points: formatPoints(row.points, locale),
        })
      )
    );
    const line = h(
      'p',
      adminStyles.meta,
      fillTemplate(messages.rankingLine, {
        quizzes: row.quizzes,
        leaves: row.leaves,
        lastSeen: dateFormat.format(new Date(row.lastSeenAt)),
      })
    );
    const details = h('details', '');
    const days = h('div', adminStyles.days);
    for (const day of row.dayPoints) {
      days.append(
        h(
          'span',
          adminStyles.day,
          `${fillTemplate(messages.dayShort, { day: day.day })}: ${formatPoints(day.points, locale)}`
        )
      );
    }
    append(
      details,
      h('summary', adminStyles.summary, messages.rankingDays),
      row.dayPoints.length > 0
        ? days
        : h('p', adminStyles.meta, messages.rankingNoDays)
    );
    append(card, title, line, details);
    panel.append(card);
  }
}
