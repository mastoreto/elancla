import { formatPassageIn } from '@ancla/content/bibleBooks';
import {
  type PublicDevotionalSummaryDto,
  QUIZ_QUESTIONS_PER_ATTEMPT,
} from '@ancla/contracts';
import { challengeWeekOf } from '@ancla/contracts/challenges/challengeWeek';
import { countdownTarget } from '@ancla/contracts/challenges/countdownTarget';
import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { lateDayValue } from '@ancla/contracts/challenges/streakGrace';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DayRow } from '../../components/DayRow';
import { GraceNotice } from '../../components/GraceNotice';
import { Screen, StateMessage } from '../../components/ui';
import { apiBaseUrl } from '../../config';
import { useChallengeContent, useParticipant } from '../../context';
import { useMessages, useRanking } from '../../hooks';
import { challengeColors, font } from '../../theme';
import { editionProgress } from '../../utils/editionProgress';
import {
  formatCalendarDay,
  formatLongDay,
  formatWeekdayDay,
  weekdayInitial,
} from '../../utils/formatDate';
import { interpolate } from '../../utils/interpolate';
import { maxPoints } from '../../utils/maxPoints';
import { pluralize } from '../../utils/pluralize';
import { resolveMediaUrl } from '../../utils/resolveMediaUrl';
import { ArchivedEdition, ArchivedHeader } from './components/ArchivedEdition';
import { ComingSoon } from './components/ComingSoon';
import { TodayCard } from './components/TodayCard';
import { TodayHeader } from './components/TodayHeader';
import { TodayStats } from './components/TodayStats';
import { UpcomingEdition, UpcomingHeader } from './components/UpcomingEdition';
import { WeekStrip } from './components/WeekStrip';

const PODIUM_SIZE = 3;

/** A capitalized date inside a sentence: Spanish and Portuguese lowercase weekdays, English keeps them. */
const midSentence = (date: string, locale: string): string =>
  locale === 'en'
    ? date
    : date.charAt(0).toLocaleLowerCase(locale) + date.slice(1);

const poolPhoto = require('../../../assets/images/pool-960.webp');
const CHURCH_URL_FALLBACK = 'https://elancla.uy';
const PENDING_LIMIT = 3;

const todayScreenStyles = StyleSheet.create({
  section: { gap: 12 },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  sectionTitle: { ...font.extrabold, color: challengeColors.ink, fontSize: 20 },
  link: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  pending: { gap: 10 },
  upToDate: { ...font.semibold, color: challengeColors.bark, fontSize: 15 },
});

function coverOf(devotional: PublicDevotionalSummaryDto) {
  const variant = devotional.cover?.image.at(-1);
  return variant
    ? { uri: resolveMediaUrl(variant.url, apiBaseUrl) }
    : poolPhoto;
}

/** "Today": the day of the edition, the participant's standing, today's reading, the week and what is pending. */
export function TodayScreen(): React.JSX.Element {
  const router = useRouter();
  const { locale, messages } = useMessages();
  const { state, reload } = useChallengeContent();
  const { progress } = useParticipant();
  const points = progress?.points.total ?? 0;
  const challenge = state.status === 'ready' ? state.challenge : null;
  const archived = challenge?.edition?.archived ?? false;
  // An edition that ended shows its final podium to everyone, with points or not.
  const ranking = useRanking(points > 0 || archived ? null : undefined, points);
  const devotionals = challenge?.devotionals ?? [];
  const standing = editionProgress(devotionals, progress);
  const { latestAvailableDay, totalDays } = standing.days;
  const current = devotionals.find((item) => item.day === latestAvailableDay);
  const { today } = messages;
  const wordmark = {
    top: messages.wordmarkTop,
    bottom: messages.wordmarkBottom,
  };

  if (!challenge) {
    return (
      <Screen header={<TodayHeader wordmark={wordmark} />} tabs>
        <StateMessage
          loading={state.status === 'loading' ? messages.loading : undefined}
          message={state.status === 'error' ? messages.loadError : undefined}
          onRetry={state.status === 'error' ? reload : undefined}
          retryLabel={messages.retry}
        />
      </Screen>
    );
  }
  if (!challenge.edition) {
    return (
      <Screen header={<TodayHeader wordmark={wordmark} />} tabs>
        <ComingSoon
          churchUrl={challenge.church.url || CHURCH_URL_FALLBACK}
          messages={messages}
        />
      </Screen>
    );
  }

  const { timezone, edition } = challenge;
  const { between } = messages;
  const passages = edition.readings
    .map((reading) => formatPassageIn(reading.passage, locale))
    .join(', ');

  if (archived) {
    const top = ranking.status === 'ready' ? ranking.ranking.top : [];
    const place =
      ranking.status === 'ready' ? ranking.ranking.me?.position : undefined;
    return (
      <Screen
        header={
          <ArchivedHeader
            line={interpolate(between.archivedLine, {
              count: totalDays,
              date: formatCalendarDay(edition.endsOn, locale),
            })}
            pill={interpolate(between.archivedPill, { year: edition.year })}
            title={edition.title}
            wordmark={wordmark}
          />
        }
        statusBar="light"
        tabs
      >
        <ArchivedEdition
          labels={{
            ...between,
            remind: between.remindShort,
            rereadTitle: interpolate(between.rereadTitle, {
              count: totalDays,
              title: edition.title,
            }),
          }}
          onRanking={() => router.navigate('/ranking')}
          onRemind={() => router.push('/configuracion')}
          onReread={() => router.navigate('/lecturas')}
          podium={top.slice(0, PODIUM_SIZE).map((entry) => ({
            position: entry.position,
            name: entry.name ?? messages.participant.rankingAnonymous,
            points: `${formatPoints(entry.points, locale)} pts`,
          }))}
          stats={[
            { value: String(standing.readDays.size), label: between.daysRead },
            { value: formatPoints(points, locale), label: today.pointsLabel },
            {
              value: place
                ? interpolate(today.position, { position: place })
                : '—',
              label: between.finalPlace,
            },
          ]}
        />
      </Screen>
    );
  }

  if (latestAvailableDay === 0) {
    const releaseAt = countdownTarget({
      devotionals,
      startsOn: edition.startsOn,
      timezone,
    }).toISOString();
    return (
      <Screen
        header={
          <UpcomingHeader
            pill={between.upcomingPill}
            subtitle={[edition.title, passages].filter(Boolean).join(' · ')}
            wordmark={wordmark}
            year={edition.year}
          />
        }
        tabs
      >
        <UpcomingEdition
          labels={{
            pill: between.upcomingPill,
            days: between.days,
            hours: between.hours,
            minutes: between.minutes,
            prepare: between.prepare,
            remind: { title: between.remindTitle, text: between.remindText },
            account: { title: between.accountTitle, text: between.accountText },
            coming: between.coming,
            tiles: [
              { big: between.tileDailyBig, text: between.tileDaily },
              { big: between.tileQuizBig, text: between.tileQuiz },
              { big: between.tileBibleBig, text: between.tileBible },
              { big: between.tileRankingBig, text: between.tileRanking },
            ],
          }}
          onAccount={() => router.push('/cuenta')}
          onRemind={() => router.push('/configuracion')}
          releaseAt={releaseAt}
          startsLine={interpolate(between.startsOn, {
            date: midSentence(
              formatLongDay(releaseAt, locale, timezone),
              locale
            ),
          })}
        />
      </Screen>
    );
  }

  const week = challengeWeekOf(Math.max(latestAvailableDay, 1));
  const statusOf = (day: number) =>
    standing.readDays.has(day)
      ? 'read'
      : day === latestAvailableDay
        ? 'today'
        : day < latestAvailableDay
          ? 'missed'
          : 'future';
  const streak = standing.summary.currentStreak;
  const position =
    ranking.status === 'ready' ? (ranking.ranking.me?.position ?? null) : null;
  // The server serves each attempt its own questions (plan 1.14): the count is the attempt's.
  const questions = current?.hasQuiz ? QUIZ_QUESTIONS_PER_ATTEMPT : 0;
  const statusLabels = {
    read: today.dayRead,
    missed: today.dayMissed,
    today: today.dayToday,
    future: today.dayNext,
  };
  const weekDays = devotionals
    .filter((item) => challengeWeekOf(item.day) === week)
    .map((item) => ({
      day: item.day,
      weekday: weekdayInitial(item.publishAt, locale, timezone),
      status: statusOf(item.day) as 'read' | 'today' | 'missed' | 'future',
      slug: item.state === 'published' ? item.slug : null,
      label: `${interpolate(messages.day, { day: item.day })}, ${statusLabels[statusOf(item.day)].toLowerCase()}`,
    }));
  const pending = devotionals
    .filter((item) => statusOf(item.day) === 'missed')
    .slice(-PENDING_LIMIT)
    .reverse();
  const meta = (item: PublicDevotionalSummaryDto, withTime: boolean): string =>
    [
      formatPassageIn(item.passage, locale),
      withTime && item.readingMinutes
        ? interpolate(messages.readingTime, { minutes: item.readingMinutes })
        : null,
    ]
      .filter(Boolean)
      .join(' · ');

  return (
    <Screen
      gap={28}
      header={
        <TodayHeader
          dateLine={interpolate(today.dateLine, {
            date: formatLongDay(new Date().toISOString(), locale, timezone),
            week,
          })}
          title={
            latestAvailableDay > 0
              ? interpolate(today.dayOf, {
                  day: latestAvailableDay,
                  total: totalDays,
                })
              : challenge.edition.title
          }
          wordmark={wordmark}
        />
      }
      tabs
    >
      <TodayStats
        points={{
          value: formatPoints(points, locale),
          label: today.pointsLabel,
        }}
        position={{
          value:
            position === null ? '—' : interpolate(today.position, { position }),
          label: today.rankingLabel,
        }}
        streak={{
          value: String(streak),
          label: pluralize(locale, streak, {
            one: today.streakLabelOne,
            other: today.streakLabel,
          }),
        }}
      />
      {current ? (
        <View style={todayScreenStyles.section}>
          <Text
            accessibilityRole="header"
            style={todayScreenStyles.sectionTitle}
          >
            {today.todayReading}
          </Text>
          <TodayCard
            cover={coverOf(current)}
            coverAlt={current.cover?.alt ?? messages.coverAlt}
            ctaLabel={current.kind === 'quiz' ? today.quizCta : today.readCta}
            dayLabel={interpolate(messages.day, { day: current.day })}
            meta={meta(current, true)}
            pointsLabel={interpolate(today.upTo, {
              points: maxPoints(current.kind, current.hasQuiz),
            })}
            quizLabel={
              questions > 0
                ? pluralize(locale, questions, {
                    one: today.quizQuestionsOne,
                    other: today.quizQuestions,
                  }).replace('{count}', String(questions))
                : undefined
            }
            slug={current.slug}
            title={current.title}
          />
        </View>
      ) : (
        <StateMessage message={messages.progressSoon} />
      )}
      {weekDays.length > 0 ? (
        <View style={todayScreenStyles.section}>
          <View style={todayScreenStyles.sectionHead}>
            <Text
              accessibilityRole="header"
              style={todayScreenStyles.sectionTitle}
            >
              {today.thisWeekTitle}
            </Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.navigate('/lecturas')}
            >
              <Text style={todayScreenStyles.link}>{today.seeAll}</Text>
            </Pressable>
          </View>
          <WeekStrip days={weekDays} />
        </View>
      ) : null}
      {latestAvailableDay > 1 ? (
        <View style={todayScreenStyles.pending}>
          <Text
            accessibilityRole="header"
            style={todayScreenStyles.sectionTitle}
          >
            {today.pending}
          </Text>
          {pending.length === 0 ? (
            <Text style={todayScreenStyles.upToDate}>{today.upToDate}</Text>
          ) : null}
          {standing.dailyRelease &&
          !standing.grace.used &&
          pending.length > 0 ? (
            <GraceNotice
              text={messages.grace.available}
              title={messages.grace.title}
            />
          ) : null}
          {pending.map((item) => (
            <DayRow
              day={item.day}
              key={item.day}
              meta={
                standing.dailyRelease &&
                lateDayValue(standing.grace, item.day) === 'half'
                  ? interpolate(messages.grace.pendingMetaHalf, {
                      date: formatWeekdayDay(item.publishAt, locale, timezone),
                    })
                  : `${formatWeekdayDay(item.publishAt, locale, timezone)} · ${today.stillCounts}`
              }
              slug={item.slug}
              state="missed"
              title={item.title}
            />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
