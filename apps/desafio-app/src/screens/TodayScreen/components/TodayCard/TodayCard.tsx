import { useRouter } from 'expo-router';
import {
  Image,
  type ImageSourcePropType,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Icon } from '../../../../components/Icon';
import { Button } from '../../../../components/ui';
import { challengeColors, font, shadows } from '../../../../theme';
import { wrapTitle } from '../../../../utils/wrapTitle';

interface TodayCardProps {
  slug: string | null;
  cover: ImageSourcePropType;
  coverAlt: string;
  dayLabel: string;
  title: string;
  meta: string;
  /** "Cuestionario · 3 preguntas", when the day has questions. */
  quizLabel?: string;
  /** "hasta +30 pts". */
  pointsLabel?: string;
  ctaLabel: string;
}

const todayCardStyles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderRadius: 28,
    backgroundColor: challengeColors.surface,
    ...shadows.card,
  },
  cover: { width: '100%', height: 160 },
  dayPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    borderRadius: 999,
    backgroundColor: challengeColors.sun,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  dayPillText: { ...font.extrabold, color: challengeColors.ink, fontSize: 13 },
  body: { gap: 10, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 20 },
  title: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 26,
    lineHeight: 28,
  },
  meta: { ...font.semibold, color: challengeColors.bark, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  quizChip: { borderWidth: 1.5, borderColor: 'rgba(31,42,48,0.2)' },
  pointsChip: { backgroundColor: challengeColors.sunTint },
  chipText: { ...font.bold, color: challengeColors.ink, fontSize: 13 },
  cta: { marginTop: 6 },
});

/** The reading of the day: photo with its day, title, passage, quiz and points, and the way in. */
export function TodayCard({
  slug,
  cover,
  coverAlt,
  dayLabel,
  title,
  meta,
  quizLabel,
  pointsLabel,
  ctaLabel,
}: TodayCardProps): React.JSX.Element {
  const router = useRouter();
  return (
    <View style={todayCardStyles.container}>
      <View>
        <Image
          accessibilityLabel={coverAlt}
          resizeMode="cover"
          source={cover}
          style={todayCardStyles.cover}
        />
        <View style={todayCardStyles.dayPill}>
          <Text style={todayCardStyles.dayPillText}>{dayLabel}</Text>
        </View>
      </View>
      <View style={todayCardStyles.body}>
        <Text
          // Titles wrap whole words: Android would otherwise hyphenate them.
          accessibilityRole="header"
          android_hyphenationFrequency="none"
          style={todayCardStyles.title}
        >
          {wrapTitle(title)}
        </Text>
        <Text style={todayCardStyles.meta}>{meta}</Text>
        {quizLabel || pointsLabel ? (
          <View style={todayCardStyles.chips}>
            {quizLabel ? (
              <View style={[todayCardStyles.chip, todayCardStyles.quizChip]}>
                <Icon name="quiz" size={14} strokeWidth={2.4} />
                <Text style={todayCardStyles.chipText}>{quizLabel}</Text>
              </View>
            ) : null}
            {pointsLabel ? (
              <View style={[todayCardStyles.chip, todayCardStyles.pointsChip]}>
                <Text style={todayCardStyles.chipText}>{pointsLabel}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
        {slug ? (
          <View style={todayCardStyles.cta}>
            <Button
              icon="arrowRight"
              label={ctaLabel}
              onPress={() => router.push(`/dia/${slug}`)}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}
