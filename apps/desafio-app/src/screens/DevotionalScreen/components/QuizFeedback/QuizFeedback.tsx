import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../../../components/Icon';
import { challengeColors, font } from '../../../../theme';

interface QuizFeedbackProps {
  right: boolean;
  title: string;
  /** The right answer when the pick was wrong, then the explanation. */
  lines: string[];
}

const quizFeedbackStyles = StyleSheet.create({
  container: {
    gap: 6,
    marginTop: 8,
    borderRadius: 24,
    backgroundColor: challengeColors.ink,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  title: { ...font.extrabold, color: challengeColors.paper, fontSize: 18 },
  text: {
    ...font.regular,
    color: 'rgba(255,250,240,0.86)',
    fontSize: 15,
    lineHeight: 23,
  },
});

/** The dark panel after an answer: right or not, and why. */
export function QuizFeedback({
  right,
  title,
  lines,
}: QuizFeedbackProps): React.JSX.Element {
  return (
    <View accessibilityLiveRegion="polite" style={quizFeedbackStyles.container}>
      <View style={quizFeedbackStyles.head}>
        <View
          style={[
            quizFeedbackStyles.dot,
            {
              backgroundColor: right
                ? challengeColors.sky
                : challengeColors.ember,
            },
          ]}
        >
          <Icon name={right ? 'check' : 'close'} size={18} strokeWidth={3} />
        </View>
        <Text style={quizFeedbackStyles.title}>{title}</Text>
      </View>
      {lines.map((line) => (
        <Text key={line} style={quizFeedbackStyles.text}>
          {line}
        </Text>
      ))}
    </View>
  );
}
