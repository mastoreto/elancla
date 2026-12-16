import { OPEN_ANSWER_MAX_LENGTH } from '@ancla/contracts';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

interface QuizOpenAnswerProps {
  /** Names the field for screen readers: the question being answered. */
  question: string;
  label: string;
  placeholder: string;
  hint: string;
  value: string;
  disabled: boolean;
  onChange: (text: string) => void;
}

const MIN_HEIGHT = 140;

const quizOpenAnswerStyles = StyleSheet.create({
  container: { gap: 8 },
  label: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  input: {
    ...font.semibold,
    minHeight: MIN_HEIGHT,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'rgba(31,42,48,0.14)',
    backgroundColor: challengeColors.surface,
    boxShadow: '0 3px 0 rgba(31,42,48,0.08)',
    color: challengeColors.ink,
    fontSize: 16,
    lineHeight: 23,
    paddingHorizontal: 16,
    paddingVertical: 14,
    textAlignVertical: 'top',
  },
  disabled: { opacity: 0.6 },
  hint: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 14,
    textAlign: 'center',
  },
});

/**
 * The written answer of an open question (plan 1.16): a plain multiline field. It carries no
 * answer and no verdict; the server grades what is sent.
 */
export function QuizOpenAnswer({
  question,
  label,
  placeholder,
  hint,
  value,
  disabled,
  onChange,
}: QuizOpenAnswerProps): React.JSX.Element {
  return (
    <View style={quizOpenAnswerStyles.container}>
      <Text style={quizOpenAnswerStyles.label}>{label}</Text>
      <TextInput
        accessibilityHint={question}
        accessibilityLabel={label}
        editable={!disabled}
        maxLength={OPEN_ANSWER_MAX_LENGTH}
        multiline
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={challengeColors.bark}
        style={[
          quizOpenAnswerStyles.input,
          disabled && quizOpenAnswerStyles.disabled,
        ]}
        testID="quiz-open-input"
        value={value}
      />
      <Text style={quizOpenAnswerStyles.hint}>{hint}</Text>
    </View>
  );
}
