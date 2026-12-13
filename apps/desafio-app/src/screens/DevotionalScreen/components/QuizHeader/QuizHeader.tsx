import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundButton } from '../../../../components/ui';
import { challengeColors, font } from '../../../../theme';

interface QuizHeaderProps {
  title: string;
  /** "+5 pts": what the current question gives. */
  points: string;
  /** What screen readers say for the pill ("Tiempo: 9:41"). */
  pointsLabel?: string;
  total: number;
  /** How many segments are filled (answered plus the current one). */
  filled: number;
  closeLabel: string;
  onClose: () => void;
}

const quizHeaderStyles = StyleSheet.create({
  container: {
    gap: 14,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    backgroundColor: challengeColors.sky,
    paddingHorizontal: 12,
    paddingBottom: 96,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  points: {
    height: 32,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: challengeColors.paper,
    paddingHorizontal: 12,
  },
  pointsText: { ...font.extrabold, color: challengeColors.ink, fontSize: 13 },
  segments: { flexDirection: 'row', gap: 6, paddingHorizontal: 4 },
  segment: {
    flex: 1,
    height: 8,
    borderRadius: 999,
    backgroundColor: challengeColors.lineStrong,
  },
  filled: { backgroundColor: challengeColors.ink },
});

/** The sky header of a question: close, "Pregunta i de n", its points and the segments. */
export function QuizHeader({
  title,
  points,
  pointsLabel,
  total,
  filled,
  closeLabel,
  onClose,
}: QuizHeaderProps): React.JSX.Element {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[quizHeaderStyles.container, { paddingTop: top + 12 }]}>
      <View style={quizHeaderStyles.row}>
        <RoundButton
          icon="close"
          iconSize={20}
          label={closeLabel}
          onPress={onClose}
          strokeWidth={2.6}
          tone="onColor"
        />
        <Text accessibilityRole="header" style={quizHeaderStyles.title}>
          {title}
        </Text>
        <View
          accessibilityLabel={pointsLabel}
          accessible={Boolean(pointsLabel)}
          style={quizHeaderStyles.points}
        >
          <Text style={quizHeaderStyles.pointsText}>{points}</Text>
        </View>
      </View>
      <View style={quizHeaderStyles.segments}>
        {Array.from({ length: total }, (_, index) => (
          <View
            // biome-ignore lint/suspicious/noArrayIndexKey: one segment per question, never reordered
            key={index}
            style={[
              quizHeaderStyles.segment,
              index < filled && quizHeaderStyles.filled,
            ]}
          />
        ))}
      </View>
    </View>
  );
}
