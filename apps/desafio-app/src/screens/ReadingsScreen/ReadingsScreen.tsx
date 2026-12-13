import { formatPassageIn } from '@ancla/content/bibleBooks';
import type { PublicDevotionalSummaryDto } from '@ancla/contracts';
import {
  filterDevotionals,
  type ReadingsFilter,
} from '@ancla/contracts/challenges/challengeSearch';
import { challengeWeekOf } from '@ancla/contracts/challenges/challengeWeek';
import { dayStatus } from '@ancla/contracts/challenges/dayStatus';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DayRow, type DayRowState } from '../../components/DayRow';
import {
  Chip,
  PageHeader,
  ProgressBar,
  Screen,
  SearchField,
  StateMessage,
} from '../../components/ui';
import { useChallengeContent, useParticipant } from '../../context';
import { useMessages } from '../../hooks';
import { challengeColors, font } from '../../theme';
import { dayRowState } from '../../utils/dayRowState';
import { editionProgress } from '../../utils/editionProgress';
import { formatDay, formatShortDay } from '../../utils/formatDate';
import { interpolate } from '../../utils/interpolate';
import { CompleteWeek } from './components/CompleteWeek';
import { WeekHeading } from './components/WeekHeading';

const FILTERS: readonly ReadingsFilter[] = ['all', 'pending', 'quiz'];

const readingsScreenStyles = StyleSheet.create({
  top: { gap: 16 },
  progress: { gap: 8 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between' },
  progressText: { ...font.bold, color: challengeColors.ink, fontSize: 14 },
  percent: { ...font.bold, color: challengeColors.bark, fontSize: 14 },
  filters: { gap: 8 },
  week: { gap: 10 },
  days: { gap: 8 },
  empty: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 15,
    textAlign: 'center',
  },
});

/** "Readings": every day of the edition by week, with a search and filters. */
export function ReadingsScreen(): React.JSX.Element {
  const { locale, messages } = useMessages();
  const { state, reload } = useChallengeContent();
  const { progress } = useParticipant();
  const [filter, setFilter] = useState<ReadingsFilter>('all');
  const [query, setQuery] = useState('');
  const text = messages.readingsIndex;
  const header = <PageHeader title={messages.nav.readings} />;

  if (state.status !== 'ready' || !state.challenge.edition) {
    return (
      <Screen tabs>
        {header}
        <StateMessage
          loading={state.status === 'loading' ? messages.loading : undefined}
          message={
            state.status === 'error'
              ? messages.loadError
              : messages.progressSoon
          }
          onRetry={state.status === 'error' ? reload : undefined}
          retryLabel={messages.retry}
        />
      </Screen>
    );
  }

  const { devotionals, timezone } = state.challenge;
  const standing = editionProgress(devotionals, progress);
  const { totalDays } = standing.days;
  const read = standing.readDays.size;
  const answered = new Set(standing.quizDays);
  const statusOf = (day: number) => dayStatus(day, standing);
  const unread = devotionals.filter((item) =>
    ['missed', 'today'].includes(statusOf(item.day))
  ).length;
  const shown = filterDevotionals(devotionals, {
    filter,
    query,
    readDays: standing.readDays,
    passageOf: (day) => {
      const item = devotionals.find((devotional) => devotional.day === day);
      return item ? formatPassageIn(item.passage, locale) : '';
    },
  });
  const weeks = [...new Set(shown.map((item) => challengeWeekOf(item.day)))];
  const filterLabels: Record<ReadingsFilter, string> = {
    all: text.filterAll,
    pending: interpolate(text.filterUnread, { count: unread }),
    quiz: text.filterQuiz,
  };
  const badges: Record<DayRowState, string | undefined> = {
    today: text.badgeToday,
    done: text.badgeDone,
    read: text.badgeQuizPending,
    missed: text.badgeUnread,
    locked: undefined,
  };

  const row = (item: PublicDevotionalSummaryDto) => {
    const rowState = dayRowState({
      status: statusOf(item.day),
      hasQuiz: item.kind === 'quiz' || item.hasQuiz,
      answered: answered.has(item.day),
    });
    const isLocked = rowState === 'locked';
    const meta = isLocked
      ? interpolate(text.lockedMeta, {
          date: formatDay(item.publishAt, locale, timezone),
        })
      : [
          formatPassageIn(item.passage, locale),
          item.readingMinutes
            ? interpolate(text.minutes, { minutes: item.readingMinutes })
            : null,
        ]
          .filter(Boolean)
          .join(' · ');
    return (
      <DayRow
        badge={badges[rowState]}
        day={item.day}
        key={item.day}
        meta={meta}
        slug={item.state === 'published' ? item.slug : null}
        state={rowState}
        title={
          isLocked ? interpolate(messages.day, { day: item.day }) : item.title
        }
      />
    );
  };

  return (
    <Screen gap={22} tabs>
      <View style={readingsScreenStyles.top}>
        {header}
        <View style={readingsScreenStyles.progress}>
          <View style={readingsScreenStyles.progressRow}>
            <Text style={readingsScreenStyles.progressText}>
              {interpolate(text.progress, { read, total: totalDays })}
            </Text>
            <Text style={readingsScreenStyles.percent}>
              {interpolate(text.percent, {
                percent: totalDays ? Math.round((read / totalDays) * 100) : 0,
              })}
            </Text>
          </View>
          <ProgressBar
            color={challengeColors.sky}
            height={10}
            trackColor="rgba(31,42,48,0.1)"
            value={totalDays ? read / totalDays : 0}
          />
        </View>
        <SearchField
          onChange={setQuery}
          placeholder={text.search}
          value={query}
        />
        <ScrollView
          contentContainerStyle={readingsScreenStyles.filters}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {FILTERS.map((option) => (
            <Chip
              key={option}
              label={filterLabels[option]}
              onPress={() => setFilter(option)}
              selected={option === filter}
            />
          ))}
        </ScrollView>
      </View>
      {weeks.length === 0 ? (
        <Text style={readingsScreenStyles.empty}>{text.empty}</Text>
      ) : null}
      {weeks.map((week) => {
        const weekAll = devotionals.filter(
          (item) => challengeWeekOf(item.day) === week
        );
        const weekShown = shown.filter(
          (item) => challengeWeekOf(item.day) === week
        );
        const weekRead = weekAll.filter((item) =>
          standing.readDays.has(item.day)
        ).length;
        const quizzes = weekAll.filter((item) => answered.has(item.day)).length;
        const first = weekAll[0];
        const last = weekAll.at(-1);
        const released = weekAll.filter((item) => item.state === 'published');
        if (released.length === 0) {
          // A week not out yet: only its first day, locked, as a preview.
          return (
            <View key={week} style={readingsScreenStyles.week}>
              <WeekHeading
                detail={
                  first
                    ? interpolate(text.weekFrom, {
                        date: formatShortDay(first.publishAt, locale, timezone),
                      })
                    : ''
                }
                title={interpolate(messages.today.thisWeek, { week })}
                upcoming
              />
              {first ? row(first) : null}
            </View>
          );
        }
        if (weekRead === weekAll.length && filter === 'all' && !query) {
          return (
            <CompleteWeek
              key={week}
              summary={interpolate(text.weekSummary, {
                read: weekRead,
                total: weekAll.length,
                quizzes,
              })}
              title={interpolate(text.weekCompleteTitle, { week })}
            >
              {weekShown.map(row)}
            </CompleteWeek>
          );
        }
        return (
          <View key={week} style={readingsScreenStyles.week}>
            <WeekHeading
              detail={interpolate(text.weekRange, {
                read: weekRead,
                total: weekAll.length,
                from: first
                  ? (formatShortDay(first.publishAt, locale, timezone).split(
                      ' '
                    )[0] ?? '')
                  : '',
                to: last
                  ? formatShortDay(last.publishAt, locale, timezone)
                  : '',
              })}
              title={interpolate(messages.today.thisWeek, { week })}
            />
            <View style={readingsScreenStyles.days}>
              {/* Newest first, as in the design: today on top. */}
              {weekShown
                .filter(
                  (item) =>
                    item.state === 'published' ||
                    item === weekShown.find((day) => day.state !== 'published')
                )
                .slice()
                .reverse()
                .map(row)}
            </View>
          </View>
        );
      })}
    </Screen>
  );
}
