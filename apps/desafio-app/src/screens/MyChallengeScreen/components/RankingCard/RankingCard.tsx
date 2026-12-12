import type { PublicChallengeRankingDto } from '@ancla/contracts';
import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { challengeApi } from '../../../../api';
import { useParticipant } from '../../../../context';
import { useMessages } from '../../../../hooks';
import type { AppMessages } from '../../../../i18n';
import { challengeColors, radii } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';
import { pickRankingWeek } from '../../../../utils/pickRankingWeek';
import { Card } from '../Card';

interface RankingCardProps {
  /** The edition's current week, or `null` before it starts. */
  currentWeek: number | null;
  /** `true` once every day of the edition is out. */
  editionEnded: boolean;
  totalWeeks: number;
  messages: AppMessages;
}

type RankingState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; ranking: PublicChallengeRankingDto };

const rankingCardStyles = StyleSheet.create({
  weeks: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  week: {
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: challengeColors.ink,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  weekSelected: { backgroundColor: challengeColors.ink },
  weekText: { color: challengeColors.ink, fontSize: 14, fontWeight: '700' },
  weekTextSelected: { color: challengeColors.paper },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  position: {
    width: 28,
    color: challengeColors.bark,
    fontSize: 16,
    fontWeight: '800',
  },
  name: { flex: 1, color: challengeColors.ink, fontSize: 16 },
  points: { color: challengeColors.ink, fontSize: 15, fontWeight: '700' },
  muted: { color: challengeColors.bark, fontSize: 14 },
  me: { color: challengeColors.ink, fontSize: 16, fontWeight: '800' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchLabel: {
    flex: 1,
    color: challengeColors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  help: { color: challengeColors.bark, fontSize: 13, lineHeight: 18 },
});

/** The top ten of a week (or the total), the caller's place and the "show my name" switch. */
export function RankingCard({
  currentWeek,
  editionEnded,
  totalWeeks,
  messages,
}: RankingCardProps): React.JSX.Element {
  const { participant: text } = messages;
  const { locale } = useMessages();
  const { me, setMe, progress, loaded } = useParticipant();
  // `undefined` until the participant's points are known: the opening week depends on them.
  const [week, setWeek] = useState<number | null | undefined>(undefined);
  const [state, setState] = useState<RankingState>({ status: 'loading' });
  const [savingName, setSavingName] = useState(false);
  const points = progress?.points.total ?? 0;

  useEffect(() => {
    if (week !== undefined || !loaded) return;
    setWeek(
      pickRankingWeek({
        currentWeek,
        editionEnded,
        pointsByWeek: progress?.points.byWeek ?? {},
      })
    );
  }, [week, loaded, currentWeek, editionEnded, progress]);

  // Reload when the week changes and when the participant's points do (a new reading).
  // biome-ignore lint/correctness/useExhaustiveDependencies: `points` is the refresh trigger
  useEffect(() => {
    if (week === undefined) return;
    let cancelled = false;
    setState({ status: 'loading' });
    challengeApi
      .loadRanking(week ?? undefined)
      .then((ranking) => {
        if (cancelled) return;
        setState(ranking ? { status: 'ready', ranking } : { status: 'error' });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [week, points]);

  const toggleName = useCallback(
    async (value: boolean) => {
      setSavingName(true);
      try {
        const next = await challengeApi.setShowNameInRanking(value);
        if (next) setMe(next);
      } catch {
        // The switch keeps its last saved value.
      } finally {
        setSavingName(false);
      }
    },
    [setMe]
  );

  const options: (number | null)[] = [
    null,
    ...Array.from({ length: totalWeeks }, (_, index) => index + 1),
  ];

  return (
    <Card text={text.rankingText} title={text.rankingTitle}>
      <Text style={rankingCardStyles.muted}>{text.rankingWeekLabel}</Text>
      <View style={rankingCardStyles.weeks}>
        {options.map((option) => {
          const selected = option === week;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={option ?? 'total'}
              onPress={() => setWeek(option)}
              style={[
                rankingCardStyles.week,
                selected && rankingCardStyles.weekSelected,
              ]}
            >
              <Text
                style={[
                  rankingCardStyles.weekText,
                  selected && rankingCardStyles.weekTextSelected,
                ]}
              >
                {option === null
                  ? text.rankingTotal
                  : interpolate(text.rankingWeek, { week: option })}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {state.status === 'error' ? (
        <Text style={rankingCardStyles.muted}>{text.rankingError}</Text>
      ) : null}
      {state.status === 'ready' && state.ranking.top.length === 0 ? (
        <Text style={rankingCardStyles.muted}>{text.rankingEmpty}</Text>
      ) : null}
      {state.status === 'ready'
        ? state.ranking.top.map((entry) => (
            <View
              key={`${entry.position}-${entry.name ?? ''}-${entry.points}`}
              style={rankingCardStyles.row}
            >
              <Text style={rankingCardStyles.position}>{entry.position}</Text>
              <Text style={rankingCardStyles.name}>
                {entry.name ?? text.rankingAnonymous}
              </Text>
              <Text style={rankingCardStyles.points}>
                {interpolate(text.rankingPoints, {
                  points: formatPoints(entry.points, locale),
                })}
              </Text>
            </View>
          ))
        : null}
      {state.status === 'ready' && state.ranking.top.length > 0 ? (
        <Text
          style={
            state.ranking.me ? rankingCardStyles.me : rankingCardStyles.muted
          }
        >
          {state.ranking.me
            ? interpolate(text.rankingMe, {
                position: state.ranking.me.position,
                points: formatPoints(state.ranking.me.points, locale),
              })
            : text.rankingNoPoints}
        </Text>
      ) : null}
      <>
        <View style={rankingCardStyles.switchRow}>
          <Text style={rankingCardStyles.switchLabel}>
            {text.showNameLabel}
          </Text>
          <Switch
            accessibilityLabel={text.showNameLabel}
            disabled={savingName}
            onValueChange={(value) => void toggleName(value)}
            thumbColor={challengeColors.ink}
            trackColor={{
              true: challengeColors.sky,
              false: challengeColors.bark,
            }}
            value={me?.showNameInRanking ?? false}
          />
        </View>
        <Text style={rankingCardStyles.help}>{text.showNameHelp}</Text>
      </>
    </Card>
  );
}
