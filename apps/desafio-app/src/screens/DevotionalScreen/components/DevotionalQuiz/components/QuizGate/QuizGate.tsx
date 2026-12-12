import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../../../../../../components/ui';
import { challengeColors, radii } from '../../../../../../theme';

interface QuizGateProps {
  /** An attempt is already open: coming back to it counts as a leave. */
  resuming: boolean;
  starting: boolean;
  failed: boolean;
  messages: {
    quizWarningTitle: string;
    quizWarning: string;
    quizResumeNote: string;
    quizStart: string;
    quizStarting: string;
    quizLoadError: string;
  };
  onStart: () => void;
}

const quizGateStyles = StyleSheet.create({
  container: { gap: 16 },
  warning: {
    gap: 8,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: challengeColors.ember,
    backgroundColor: challengeColors.sun,
    padding: 16,
  },
  title: { color: challengeColors.ink, fontSize: 17, fontWeight: '800' },
  text: { color: challengeColors.ink, fontSize: 15, lineHeight: 22 },
  resume: { color: challengeColors.ember, fontSize: 14, fontWeight: '700' },
  error: { color: challengeColors.ember, fontSize: 15, fontWeight: '700' },
});

/** The humorous warning before a quiz starts (plan 1.14): leaving the screen costs points. */
export function QuizGate({
  resuming,
  starting,
  failed,
  messages,
  onStart,
}: QuizGateProps): React.JSX.Element {
  return (
    <View style={quizGateStyles.container}>
      <View style={quizGateStyles.warning}>
        <Text accessibilityRole="header" style={quizGateStyles.title}>
          {messages.quizWarningTitle}
        </Text>
        <Text style={quizGateStyles.text}>{messages.quizWarning}</Text>
        {resuming ? (
          <Text style={quizGateStyles.resume}>{messages.quizResumeNote}</Text>
        ) : null}
      </View>
      {failed ? (
        <Text style={quizGateStyles.error}>{messages.quizLoadError}</Text>
      ) : null}
      <Button
        label={starting ? messages.quizStarting : messages.quizStart}
        loading={starting}
        onPress={onStart}
      />
    </View>
  );
}
