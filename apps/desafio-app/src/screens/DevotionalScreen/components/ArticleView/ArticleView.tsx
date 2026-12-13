import { formatPassageIn } from '@ancla/content/bibleBooks';
import type { PublicDevotionalDto } from '@ancla/contracts';
import { READING_POINTS } from '@ancla/contracts/challenges/challengeScore';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiBaseUrl } from '../../../../config';
import { useBibleVersion, useMessages, usePreference } from '../../../../hooks';
import { challengeColors, font } from '../../../../theme';
import { formatLongDay } from '../../../../utils/formatDate';
import { interpolate } from '../../../../utils/interpolate';
import { maxPoints } from '../../../../utils/maxPoints';
import { resolveMediaUrl } from '../../../../utils/resolveMediaUrl';
import { useDaySave } from '../../hooks/useDaySave';
import { usePassageQuote } from '../../hooks/usePassageQuote';
import { DayNav } from '../DayNav';
import { MarkReadBar } from '../MarkReadBar';
import { PassageCard } from '../PassageCard';
import { READING_TOP_BAR_HEIGHT, ReadingTopBar } from '../ReadingTopBar';
import { RichBody } from '../RichBody';
import { ThinkCard } from '../ThinkCard';

const poolPhoto = require('../../../../../assets/images/pool-960.webp');
// The reader's text sizes, cycled by "Aa".
const TEXT_SCALES = [1, 1.12, 1.25] as const;
const isScale = (value: unknown): value is number =>
  typeof value === 'number' && TEXT_SCALES.includes(value as 1);
const BOTTOM_BAR_SPACE = 110;

interface ArticleViewProps {
  devotional: PublicDevotionalDto;
  timezone: string;
}

const articleViewStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: challengeColors.paper },
  cover: { height: 200, marginHorizontal: 16, borderRadius: 28 },
  head: { gap: 12, paddingHorizontal: 24, paddingTop: 24 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dayPill: {
    borderRadius: 999,
    backgroundColor: challengeColors.sun,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  timePill: {
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(31,42,48,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  pillText: { ...font.extrabold, color: challengeColors.ink, fontSize: 13 },
  timeText: { ...font.bold, color: challengeColors.ink, fontSize: 13 },
  title: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 38,
    lineHeight: 40,
  },
  byline: { ...font.semibold, color: challengeColors.bark, fontSize: 14 },
  body: { gap: 28, paddingHorizontal: 24, paddingTop: 28 },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});

/** A reading (Lectura): cover, title, passage, body, its questions, the days around it and "mark as read". */
export function ArticleView({
  devotional,
  timezone,
}: ArticleViewProps): React.JSX.Element {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { locale, messages } = useMessages();
  const { version } = useBibleVersion();
  const [scale, setScale] = usePreference<number>('reading-size', 1, isScale);
  const [progress, setProgress] = useState(0);
  const quote = usePassageQuote(devotional.passage, version);
  const day = useDaySave(devotional.day);
  const { reader } = messages;
  const coverVariant = devotional.cover?.image.at(-1);
  const minutes = devotional.readingMinutes ?? 0;
  const minutesLeft = Math.max(Math.ceil(minutes * (1 - progress)), 0);
  const linkedQuiz =
    devotional.linkedDevotional?.kind === 'quiz'
      ? devotional.linkedDevotional
      : null;
  const questions = devotional.quiz?.length ?? 0;

  function onScroll({
    nativeEvent,
  }: NativeSyntheticEvent<NativeScrollEvent>): void {
    const scrollable =
      nativeEvent.contentSize.height - nativeEvent.layoutMeasurement.height;
    setProgress(
      scrollable > 0 ? Math.min(nativeEvent.contentOffset.y / scrollable, 1) : 1
    );
  }

  return (
    <View style={articleViewStyles.container}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: top + READING_TOP_BAR_HEIGHT + 16,
          paddingBottom: BOTTOM_BAR_SPACE + 32,
        }}
        onScroll={onScroll}
        scrollEventThrottle={32}
      >
        <Image
          accessibilityLabel={devotional.cover?.alt ?? messages.coverAlt}
          resizeMode="cover"
          source={
            coverVariant
              ? { uri: resolveMediaUrl(coverVariant.url, apiBaseUrl) }
              : poolPhoto
          }
          style={articleViewStyles.cover}
        />
        <View style={articleViewStyles.head}>
          <View style={articleViewStyles.pills}>
            <View style={articleViewStyles.dayPill}>
              <Text style={articleViewStyles.pillText}>
                {interpolate(messages.day, { day: devotional.day })}
              </Text>
            </View>
            {minutes ? (
              <View style={articleViewStyles.timePill}>
                <Text style={articleViewStyles.timeText}>
                  {interpolate(messages.readingTime, { minutes })}
                </Text>
              </View>
            ) : null}
          </View>
          <Text accessibilityRole="header" style={articleViewStyles.title}>
            {devotional.title}
          </Text>
          <Text style={articleViewStyles.byline}>
            {[
              devotional.author.name
                ? interpolate(messages.by, { name: devotional.author.name })
                : null,
              formatLongDay(
                devotional.publishAt,
                locale,
                timezone
              ).toLowerCase(),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
        <View style={articleViewStyles.body}>
          <PassageCard
            book={devotional.passage.book}
            chapter={devotional.passage.chapter}
            openLabel={reader.openChapter}
            quote={quote}
            reference={`${formatPassageIn(devotional.passage, locale)} (${version})`}
          />
          {devotional.body ? (
            <RichBody
              doc={devotional.body}
              scale={scale}
              watchVideoLabel={messages.watchVideo}
            />
          ) : null}
          {questions > 0 || linkedQuiz ? (
            <ThinkCard
              cta={messages.today.quizCta}
              meta={
                questions > 0
                  ? interpolate(reader.quizMeta, {
                      count: questions,
                      points: maxPoints('quiz', questions),
                    })
                  : (linkedQuiz?.title ?? '')
              }
              onPress={() =>
                linkedQuiz
                  ? router.push(`/dia/${linkedQuiz.slug}`)
                  : router.push({
                      pathname: '/dia/[slug]',
                      params: { slug: devotional.slug, modo: 'cuestionario' },
                    })
              }
              text={messages.participant.quizIntro}
              title={messages.participant.quizTitle}
            />
          ) : null}
          <DayNav
            labels={{
              previous: reader.previous,
              next: reader.next,
              nextSoon: reader.nextSoon,
            }}
            next={devotional.next}
            previous={devotional.previous}
          />
        </View>
      </ScrollView>
      <ReadingTopBar
        labels={{ back: messages.nav.back, textSize: reader.textSize }}
        onTextSize={() =>
          setScale(
            TEXT_SCALES[
              (TEXT_SCALES.indexOf(scale as 1) + 1) % TEXT_SCALES.length
            ] ?? 1
          )
        }
        progress={progress}
        title={
          minutes
            ? interpolate(reader.minutesLeft, {
                day: devotional.day,
                minutes: minutesLeft,
              })
            : interpolate(messages.day, { day: devotional.day })
        }
      />
      <View style={articleViewStyles.bottomBar}>
        <MarkReadBar
          failed={day.failed}
          isRead={day.isRead}
          labels={{
            mark: interpolate(reader.markReadPoints, {
              points: READING_POINTS,
            }),
            read: interpolate(reader.readDone, { points: READING_POINTS }),
            saveError: messages.participant.saveError,
          }}
          onMark={() =>
            void day.save(day.savedAnswers ? [...day.savedAnswers] : undefined)
          }
          saving={day.saving}
        />
      </View>
    </View>
  );
}
