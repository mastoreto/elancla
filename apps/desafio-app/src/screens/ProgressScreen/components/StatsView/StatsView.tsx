import type { PublicDevotionalSummaryDto } from '@ancla/contracts';
import {
  challengeWeekOf,
  challengeWeeksIn,
} from '@ancla/contracts/challenges/challengeWeek';
import { dayStatus } from '@ancla/contracts/challenges/dayStatus';
import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { quizStats } from '@ancla/contracts/challenges/quizStats';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../../../components/Icon';
import { ProgressBar } from '../../../../components/ui';
import type { AppMessages, Locale } from '../../../../i18n';
import { challengeColors, font } from '../../../../theme';
import type { EditionProgress } from '../../../../utils/editionProgress';
import { formatDaysCount } from '../../../../utils/formatDaysCount';
import { interpolate } from '../../../../utils/interpolate';
import { pluralize } from '../../../../utils/pluralize';
import { DayCalendar } from '../DayCalendar';

interface StatsViewProps {
  standing: EditionProgress;
  devotionals: readonly PublicDevotionalSummaryDto[];
  locale: Locale;
  messages: AppMessages;
}

const statsViewStyles = StyleSheet.create({
  container: { gap: 24 },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderRadius: 28,
    backgroundColor: challengeColors.ember,
    padding: 20,
  },
  streakText: { flex: 1, gap: 2 },
  streakLabel: { ...font.extrabold, color: challengeColors.ink, fontSize: 14 },
  streakValue: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 34,
    lineHeight: 38,
  },
  streakBest: { ...font.bold, color: challengeColors.ink, fontSize: 13 },
  section: { gap: 12 },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  sectionTitle: { ...font.extrabold, color: challengeColors.ink, fontSize: 20 },
  sectionValue: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    gap: 4,
    borderRadius: 24,
    padding: 16,
  },
  tileLabel: { ...font.bold, color: challengeColors.ink, fontSize: 13 },
  tileValue: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 28,
    lineHeight: 32,
  },
  grace: {
    gap: 6,
    borderRadius: 24,
    backgroundColor: challengeColors.sunTint,
    padding: 16,
  },
  graceTitle: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  graceText: {
    ...font.semibold,
    color: challengeColors.ink,
    fontSize: 14,
    lineHeight: 21,
  },
  graceHalved: { ...font.extrabold, color: challengeColors.bark, fontSize: 13 },
  week: { gap: 6 },
  weekHead: { flexDirection: 'row', justifyContent: 'space-between' },
  weekLabel: { ...font.bold, color: challengeColors.ink, fontSize: 14 },
  weekValue: { ...font.bold, color: challengeColors.bark, fontSize: 14 },
});

/** "Mis estadísticas": streak, the calendar of days, the totals and every week's progress. */
export function StatsView({
  standing,
  devotionals,
  locale,
  messages,
}: StatsViewProps): React.JSX.Element {
  const { participant, progress: text, today } = messages;
  const { summary, days, readDays } = standing;
  const totalWeeks = challengeWeeksIn(days.totalDays);
  const quizzes = quizStats({
    entries: standing.entries,
    articleDays: new Set(
      devotionals
        .filter((item) => item.kind === 'article')
        .map((item) => item.day)
    ),
  });
  const statuses = Array.from({ length: days.totalDays }, (_, index) =>
    dayStatus(index + 1, standing)
  );
  const tiles: [string, string, string][] = [
    [
      participant.points,
      formatPoints(standing.points, locale),
      challengeColors.skyTint,
    ],
    [messages.nav.readings, String(quizzes.readings), challengeColors.sunTint],
    [text.quizzes, String(quizzes.quizzes), challengeColors.sunTint],
    [
      text.weeksComplete,
      interpolate(text.weeksValue, {
        done: summary.completedWeeks.length,
        total: totalWeeks,
      }),
      challengeColors.skyTint,
    ],
  ];

  return (
    <View style={statsViewStyles.container}>
      <View accessible style={statsViewStyles.streak}>
        <Icon
          color={challengeColors.ink}
          fill={challengeColors.sun}
          name="flame"
          size={56}
          strokeWidth={1.4}
        />
        <View style={statsViewStyles.streakText}>
          <Text style={statsViewStyles.streakLabel}>
            {participant.currentStreak}
          </Text>
          <Text style={statsViewStyles.streakValue}>
            {formatDaysCount(locale, participant, summary.currentStreak)}
          </Text>
          <Text style={statsViewStyles.streakBest}>
            {interpolate(text.streakBest, {
              streak: formatDaysCount(
                locale,
                participant,
                summary.longestStreak
              ),
            })}
          </Text>
        </View>
      </View>
      {standing.dailyRelease ? (
        <View accessible style={statsViewStyles.grace}>
          <Text accessibilityRole="header" style={statsViewStyles.graceTitle}>
            {messages.grace.title}
          </Text>
          <Text style={statsViewStyles.graceText}>
            {standing.grace.used
              ? messages.grace.progressUsed
              : messages.grace.progressAvailable}
          </Text>
          {standing.halvedDays > 0 ? (
            <Text style={statsViewStyles.graceHalved}>
              {interpolate(
                pluralize(locale, standing.halvedDays, {
                  one: messages.grace.halvedDaysOne,
                  other: messages.grace.halvedDays,
                }),
                { count: standing.halvedDays }
              )}
            </Text>
          ) : null}
        </View>
      ) : null}
      <View style={statsViewStyles.section}>
        <View style={statsViewStyles.sectionHead}>
          <Text accessibilityRole="header" style={statsViewStyles.sectionTitle}>
            {text.daysRead}
          </Text>
          <Text style={statsViewStyles.sectionValue}>
            {interpolate(text.daysReadValue, {
              read: readDays.size,
              total: days.totalDays,
            })}
          </Text>
        </View>
        <DayCalendar
          dayLabel={(day) => interpolate(messages.day, { day })}
          labels={{
            read: text.legendRead,
            pending: text.legendPending,
            today: text.legendToday,
          }}
          statuses={statuses}
        />
      </View>
      <View style={statsViewStyles.tiles}>
        {tiles.map(([label, value, background]) => (
          <View
            accessible
            key={label}
            style={[statsViewStyles.tile, { backgroundColor: background }]}
          >
            <Text style={statsViewStyles.tileLabel}>{label}</Text>
            <Text style={statsViewStyles.tileValue}>{value}</Text>
          </View>
        ))}
      </View>
      {totalWeeks > 0 ? (
        <View style={statsViewStyles.section}>
          <Text accessibilityRole="header" style={statsViewStyles.sectionTitle}>
            {text.byWeek}
          </Text>
          {Array.from({ length: totalWeeks }, (_, index) => {
            const week = index + 1;
            const weekDays = devotionals.filter(
              (item) => challengeWeekOf(item.day) === week
            );
            const read = weekDays.filter((item) =>
              readDays.has(item.day)
            ).length;
            const complete = weekDays.length > 0 && read === weekDays.length;
            return (
              <View key={week} style={statsViewStyles.week}>
                <View style={statsViewStyles.weekHead}>
                  <Text style={statsViewStyles.weekLabel}>
                    {interpolate(today.thisWeek, { week })}
                  </Text>
                  <Text style={statsViewStyles.weekValue}>
                    {interpolate(text.daysReadValue, {
                      read,
                      total: weekDays.length,
                    })}
                  </Text>
                </View>
                <ProgressBar
                  color={complete ? challengeColors.sky : challengeColors.sun}
                  height={12}
                  value={weekDays.length ? read / weekDays.length : 0}
                />
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
