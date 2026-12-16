import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { StyleSheet, Text, View } from 'react-native';
import { challengeApi } from '../../../../api';
import { Card, StateMessage } from '../../../../components/ui';
import { challengeColors, font } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';
import { useAdminPanel } from '../../hooks/useAdminPanel';
import type { PanelProps } from '../../types';

const rankingPanelStyles = StyleSheet.create({
  list: { gap: 8 },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  meta: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 13,
    lineHeight: 19,
  },
  days: {
    ...font.semibold,
    color: challengeColors.ink,
    fontSize: 13,
    lineHeight: 19,
  },
  empty: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 15,
    textAlign: 'center',
  },
});

/** The detailed ranking: points, quizzes, leaves, last visit and the points of each day. */
export function RankingPanel({
  messages,
  locale,
  churchId,
}: PanelProps): React.JSX.Element {
  const text = messages.churchAdmin;
  const { state } = useAdminPanel(
    () => challengeApi.loadAdminRanking(churchId),
    [churchId]
  );
  if (state.status === 'loading')
    return <StateMessage loading={messages.loading} />;
  if (state.status === 'error')
    return <Text style={rankingPanelStyles.empty}>{text.loadError}</Text>;
  const rows = state.data?.items ?? [];
  if (rows.length === 0)
    return <Text style={rankingPanelStyles.empty}>{text.rankingEmpty}</Text>;
  const when = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
  });
  return (
    <View style={rankingPanelStyles.list}>
      {rows.map((row) => (
        <Card gap={6} key={row.participantId} padding={14}>
          <Text style={rankingPanelStyles.title}>
            {`${row.position}. ${row.name}${row.churchName ? ` · ${row.churchName}` : ''} · ${interpolate(text.pointsShort, { points: formatPoints(row.points, locale) })}`}
          </Text>
          <Text style={rankingPanelStyles.meta}>
            {interpolate(text.rankingLine, {
              quizzes: row.quizzes,
              leaves: row.leaves,
              lastSeen: when.format(new Date(row.lastSeenAt)),
            })}
          </Text>
          <Text style={rankingPanelStyles.days}>
            {row.dayPoints.length === 0
              ? text.rankingNoDays
              : `${text.rankingDays}: ${row.dayPoints
                  .map(
                    (day) =>
                      `${interpolate(text.dayShort, { day: day.day })} ${formatPoints(day.points, locale)}`
                  )
                  .join(' · ')}`}
          </Text>
        </Card>
      ))}
    </View>
  );
}
