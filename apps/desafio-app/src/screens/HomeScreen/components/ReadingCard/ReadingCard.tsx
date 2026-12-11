import { formatPassageIn } from '@ancla/content/bibleBooks';
import type { PublicChallengeEditionDto } from '@ancla/contracts';
import { StyleSheet, Text, View } from 'react-native';
import type { Locale } from '../../../../i18n';
import { challengeColors, displayFont, radii } from '../../../../theme';
import { formatCalendarDay } from '../../../../utils/formatDate';

interface ReadingCardProps {
  reading: PublicChallengeEditionDto['readings'][number];
  locale: Locale;
}

const readingCardStyles = StyleSheet.create({
  container: {
    gap: 4,
    borderRadius: radii.card,
    backgroundColor: challengeColors.sun,
    paddingHorizontal: 24,
    paddingVertical: 18,
  },
  passage: {
    ...displayFont,
    color: challengeColors.ink,
    fontSize: 26,
    lineHeight: 30,
    textTransform: 'lowercase',
  },
  dates: {
    color: challengeColors.ink,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
});

/** A book (or part of it) the edition reads, with the days it covers. */
export function ReadingCard({
  reading,
  locale,
}: ReadingCardProps): React.JSX.Element {
  return (
    <View style={readingCardStyles.container}>
      <Text style={readingCardStyles.passage}>
        {formatPassageIn(reading.passage, locale)}
      </Text>
      <Text style={readingCardStyles.dates}>
        {formatCalendarDay(reading.startsOn, locale)} –{' '}
        {formatCalendarDay(reading.endsOn, locale)}
      </Text>
    </View>
  );
}
