import {
  challengeWeekOf,
  challengeWeeksIn,
} from '@ancla/contracts/challenges/challengeWeek';
import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { rankingGap } from '@ancla/contracts/challenges/rankingGap';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Screen, Segmented, StateMessage } from '../../components/ui';
import { useChallengeContent, useParticipant } from '../../context';
import { useMessages, useRanking } from '../../hooks';
import { challengeColors, font } from '../../theme';
import { challengeDays } from '../../utils/challengeDays';
import { interpolate } from '../../utils/interpolate';
import { pickRankingWeek } from '../../utils/pickRankingWeek';
import { MyPlaceBar } from './components/MyPlaceBar';
import { Podium } from './components/Podium';
import { RankingHeader } from './components/RankingHeader';
import { RankingRow } from './components/RankingRow';

const PODIUM_SIZE = 3;
const TOTAL = 'total';

const rankingScreenStyles = StyleSheet.create({
  list: { gap: 6, marginTop: 16 },
  muted: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 16,
  },
  rules: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 13,
    lineHeight: 20,
    marginHorizontal: 4,
  },
});

/** "Ranking": the podium and the list of a week (or the whole edition), and the participant's place. */
export function RankingScreen(): React.JSX.Element {
  const { locale, messages } = useMessages();
  const { state } = useChallengeContent();
  const { progress, loaded } = useParticipant();
  const { participant: text, ranking: rankingText } = messages;
  const devotionals =
    state.status === 'ready' ? state.challenge.devotionals : [];
  const days = challengeDays(devotionals);
  const totalWeeks = challengeWeeksIn(days.totalDays);
  const currentWeek =
    days.latestAvailableDay > 0
      ? challengeWeekOf(days.latestAvailableDay)
      : null;
  const editionEnded =
    days.totalDays > 0 && days.latestAvailableDay >= days.totalDays;
  const points = progress?.points.total ?? 0;
  // `undefined` until the participant's points are known: the opening week depends on them.
  const [week, setWeek] = useState<number | null | undefined>(undefined);
  const [scope, setScope] = useState<'all' | 'church'>('all');
  const ranking = useRanking(week, points, scope);

  useEffect(() => {
    if (week !== undefined || !loaded || state.status !== 'ready') return;
    setWeek(
      pickRankingWeek({
        currentWeek,
        editionEnded,
        pointsByWeek: progress?.points.byWeek ?? {},
      })
    );
  }, [week, loaded, state.status, currentWeek, editionEnded, progress]);

  const pointsLabel = (value: number): string =>
    interpolate(text.rankingPoints, { points: formatPoints(value, locale) });
  const periods = [
    { value: TOTAL, label: text.rankingTotal },
    ...Array.from({ length: totalWeeks }, (_, index) => ({
      value: String(index + 1),
      label: interpolate(rankingText.periodWeek, { week: index + 1 }),
    })),
  ];
  const top = ranking.status === 'ready' ? ranking.ranking.top : [];
  const me = ranking.status === 'ready' ? ranking.ranking.me : undefined;
  const gap = me ? rankingGap(top, me) : null;
  const nameOf = (name: string | null): string => name ?? text.rankingAnonymous;
  const isMe = (entry: { position: number; points: number }): boolean =>
    Boolean(me && entry.position === me.position && entry.points === me.points);

  return (
    <Screen
      footer={
        me ? (
          <MyPlaceBar
            note={
              gap
                ? interpolate(rankingText.gap, {
                    points: formatPoints(gap.points, locale),
                    position: gap.position,
                  })
                : rankingText.leader
            }
            points={pointsLabel(me.points)}
            position={me.position}
            you={rankingText.you}
          />
        ) : undefined
      }
      gap={14}
      header={
        <RankingHeader
          infoAccessibilityLabel={rankingText.pointsInfoLabel}
          infoLabel={rankingText.pointsInfo}
          onInfo={() =>
            Alert.alert(rankingText.pointsInfoLabel, text.rankingText)
          }
          title={messages.nav.ranking}
        >
          <Segmented
            onChange={setScope}
            options={[
              {
                value: 'all' as const,
                label: messages.churches.rankingGeneral,
              },
              {
                value: 'church' as const,
                label: messages.churches.rankingChurch,
              },
            ]}
            tone="onColor"
            value={scope}
          />
          <Segmented
            onChange={(value) =>
              setWeek(value === TOTAL ? null : Number(value))
            }
            options={periods}
            tone="onColor"
            value={week === null || week === undefined ? TOTAL : String(week)}
          />
          {top.length > 0 ? (
            <Podium
              entries={top.slice(0, PODIUM_SIZE).map((entry) => ({
                position: entry.position,
                name: nameOf(entry.name),
                points: pointsLabel(entry.points),
              }))}
            />
          ) : (
            <View />
          )}
        </RankingHeader>
      }
      tabs
    >
      {ranking.status === 'loading' ? (
        <StateMessage loading={messages.loading} />
      ) : null}
      {ranking.status === 'error' ? (
        <Text style={rankingScreenStyles.muted}>{text.rankingError}</Text>
      ) : null}
      {ranking.status === 'ready' && top.length === 0 ? (
        <Text style={rankingScreenStyles.muted}>
          {scope === 'church' && !ranking.ranking.churchName
            ? messages.churches.rankingNoChurch
            : text.rankingEmpty}
        </Text>
      ) : null}
      {top.length > PODIUM_SIZE ? (
        <View style={rankingScreenStyles.list}>
          {top.slice(PODIUM_SIZE).map((entry, index) => (
            <RankingRow
              index={index}
              isMe={isMe(entry)}
              key={`${entry.position}-${entry.name ?? ''}-${entry.points}`}
              name={isMe(entry) ? rankingText.you : nameOf(entry.name)}
              points={pointsLabel(entry.points)}
              position={entry.position}
            />
          ))}
        </View>
      ) : null}
      {ranking.status === 'ready' && !me && top.length > 0 ? (
        <Text style={rankingScreenStyles.muted}>{text.rankingNoPoints}</Text>
      ) : null}
      <Text style={rankingScreenStyles.rules}>{text.rankingText}</Text>
    </Screen>
  );
}
