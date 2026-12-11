import { formatPassageIn } from '@ancla/content/bibleBooks';
import type { PublicDevotionalDto } from '@ancla/contracts';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Pill } from '../../../../components/ui';
import { apiBaseUrl } from '../../../../config';
import type { AppMessages, Locale } from '../../../../i18n';
import { challengeColors, displayFont } from '../../../../theme';
import { formatDay } from '../../../../utils/formatDate';
import { interpolate } from '../../../../utils/interpolate';
import { resolveMediaUrl } from '../../../../utils/resolveMediaUrl';

interface DevotionalHeaderProps {
  devotional: PublicDevotionalDto;
  locale: Locale;
  timezone: string;
  messages: AppMessages;
}

const AVATAR_SIZE = 44;

const devotionalHeaderStyles = StyleSheet.create({
  container: { gap: 10 },
  day: {
    ...displayFont,
    color: challengeColors.sky,
    fontSize: 30,
    textTransform: 'lowercase',
  },
  title: {
    color: challengeColors.ink,
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
  },
  passage: { color: challengeColors.bark, fontSize: 16, fontWeight: '700' },
  author: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: challengeColors.sun,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: { color: challengeColors.ink, fontWeight: '800' },
  authorText: { flex: 1 },
  authorName: { color: challengeColors.ink, fontSize: 15, fontWeight: '700' },
  meta: { color: challengeColors.bark, fontSize: 13 },
});

/** The day, title, passage and author of a devotional. */
export function DevotionalHeader({
  devotional,
  locale,
  timezone,
  messages,
}: DevotionalHeaderProps): React.JSX.Element {
  const photo = devotional.author.photo?.[0];
  const meta = [
    devotional.readingMinutes
      ? interpolate(messages.readingTime, {
          minutes: devotional.readingMinutes,
        })
      : null,
    interpolate(messages.publishedOn, {
      date: formatDay(devotional.publishAt, locale, timezone),
    }),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={devotionalHeaderStyles.container}>
      <Text style={devotionalHeaderStyles.day}>
        {interpolate(messages.devotional, { day: devotional.day })}
      </Text>
      {devotional.kind === 'quiz' ? <Pill label={messages.quizBadge} /> : null}
      <Text accessibilityRole="header" style={devotionalHeaderStyles.title}>
        {devotional.title}
      </Text>
      <Text style={devotionalHeaderStyles.passage}>
        {messages.reading}: {formatPassageIn(devotional.passage, locale)}
      </Text>
      {devotional.author.name ? (
        <View style={devotionalHeaderStyles.author}>
          <View style={devotionalHeaderStyles.avatar}>
            {photo ? (
              <Image
                accessibilityLabel={devotional.author.name}
                source={{ uri: resolveMediaUrl(photo.url, apiBaseUrl) }}
                style={{ width: AVATAR_SIZE, height: AVATAR_SIZE }}
              />
            ) : (
              <Text style={devotionalHeaderStyles.initials}>
                {devotional.author.initials}
              </Text>
            )}
          </View>
          <View style={devotionalHeaderStyles.authorText}>
            <Text style={devotionalHeaderStyles.authorName}>
              {interpolate(messages.by, { name: devotional.author.name })}
            </Text>
            <Text style={devotionalHeaderStyles.meta}>{meta}</Text>
          </View>
        </View>
      ) : (
        <Text style={devotionalHeaderStyles.meta}>{meta}</Text>
      )}
    </View>
  );
}
