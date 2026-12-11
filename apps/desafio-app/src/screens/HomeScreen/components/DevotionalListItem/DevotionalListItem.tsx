import { formatPassageIn } from '@ancla/content/bibleBooks';
import type { PublicDevotionalSummaryDto } from '@ancla/contracts';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Pill } from '../../../../components/ui';
import type { AppMessages, Locale } from '../../../../i18n';
import { challengeColors, displayFont, radii } from '../../../../theme';
import { formatDay } from '../../../../utils/formatDate';
import { interpolate } from '../../../../utils/interpolate';

interface DevotionalListItemProps {
  devotional: PublicDevotionalSummaryDto;
  locale: Locale;
  timezone: string;
  isRead: boolean;
  messages: AppMessages;
}

const devotionalListItemStyles = StyleSheet.create({
  container: { gap: 8 },
  label: {
    ...displayFont,
    color: challengeColors.sky,
    fontSize: 30,
    lineHeight: 34,
    textTransform: 'lowercase',
  },
  card: {
    gap: 6,
    borderRadius: radii.card,
    paddingHorizontal: 24,
    paddingVertical: 18,
  },
  published: { backgroundColor: challengeColors.amber },
  next: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: challengeColors.amber,
  },
  pressed: { opacity: 0.85 },
  title: { color: challengeColors.ink, fontSize: 20, fontWeight: '700' },
  meta: { color: challengeColors.ink, fontSize: 14, fontWeight: '600' },
  nextText: { color: challengeColors.bark, fontSize: 14, fontWeight: '600' },
  cta: {
    color: challengeColors.bark,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  pills: { flexDirection: 'row', gap: 8 },
});

/** One day of the edition: published days open, upcoming ones show their date. */
export function DevotionalListItem({
  devotional,
  locale,
  timezone,
  isRead,
  messages,
}: DevotionalListItemProps): React.JSX.Element {
  const router = useRouter();
  const { slug } = devotional;
  const isQuiz = devotional.kind === 'quiz';
  const isPublished = devotional.state === 'published' && slug !== null;
  const meta = [
    `${messages.reading}: ${formatPassageIn(devotional.passage, locale)}`,
    devotional.author.name
      ? interpolate(messages.by, { name: devotional.author.name })
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const body = (
    <>
      {isQuiz || isRead ? (
        <View style={devotionalListItemStyles.pills}>
          {isQuiz ? <Pill label={messages.quizBadge} /> : null}
          {isRead ? (
            <Pill label={`✓ ${messages.participant.readOnList}`} tone="sky" />
          ) : null}
        </View>
      ) : null}
      <Text style={devotionalListItemStyles.title}>
        {interpolate(messages.day, { day: devotional.day })}: {devotional.title}
      </Text>
      <Text
        style={
          isPublished
            ? devotionalListItemStyles.meta
            : devotionalListItemStyles.nextText
        }
      >
        {meta}
      </Text>
      {isPublished ? (
        <Text style={devotionalListItemStyles.cta}>
          {isQuiz ? messages.answerQuiz : messages.read} →
        </Text>
      ) : (
        <Text style={devotionalListItemStyles.nextText}>
          {interpolate(messages.availableOn, {
            date: formatDay(devotional.publishAt, locale, timezone),
          })}
        </Text>
      )}
    </>
  );

  return (
    <View style={devotionalListItemStyles.container}>
      <Text accessible={false} style={devotionalListItemStyles.label}>
        {interpolate(messages.devotional, { day: devotional.day })}
      </Text>
      {isPublished ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push(`/dia/${slug}`)}
          style={({ pressed }) => [
            devotionalListItemStyles.card,
            devotionalListItemStyles.published,
            pressed && devotionalListItemStyles.pressed,
          ]}
        >
          {body}
        </Pressable>
      ) : (
        <View
          style={[devotionalListItemStyles.card, devotionalListItemStyles.next]}
        >
          {body}
        </View>
      )}
    </View>
  );
}
