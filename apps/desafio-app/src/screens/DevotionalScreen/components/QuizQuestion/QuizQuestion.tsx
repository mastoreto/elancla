import type { DevotionalQuiz } from '@ancla/contracts';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { challengeColors, radii } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';

type Question = DevotionalQuiz[number];

interface QuizQuestionProps {
  index: number;
  question: Question;
  /** The option picked, or `null` while unanswered. */
  answer: number | null;
  onAnswer: (choice: number) => void;
  messages: { quizCorrect: string; quizIncorrect: string };
}

const quizQuestionStyles = StyleSheet.create({
  container: { gap: 10 },
  prompt: {
    color: challengeColors.ink,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 26,
  },
  option: {
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: challengeColors.ink,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  optionCorrect: {
    backgroundColor: challengeColors.sky,
    borderColor: challengeColors.sky,
  },
  optionIncorrect: {
    backgroundColor: challengeColors.ember,
    borderColor: challengeColors.ember,
  },
  optionText: { color: challengeColors.ink, fontSize: 16 },
  feedback: { color: challengeColors.ink, fontSize: 15, fontWeight: '700' },
  explanation: { color: challengeColors.bark, fontSize: 14, lineHeight: 20 },
});

/** One multiple-choice question, graded on the device: the answer is revealed once picked (D-62). */
export function QuizQuestion({
  index,
  question,
  answer,
  onAnswer,
  messages,
}: QuizQuestionProps): React.JSX.Element {
  const answered = answer !== null;
  const correctOption = question.options[question.correctIndex] ?? '';
  return (
    <View style={quizQuestionStyles.container}>
      <Text style={quizQuestionStyles.prompt}>
        {index + 1}. {question.prompt}
      </Text>
      {question.options.map((option, optionIndex) => {
        const isCorrect = optionIndex === question.correctIndex;
        const isPicked = optionIndex === answer;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: answered, selected: isPicked }}
            disabled={answered}
            key={option}
            onPress={() => onAnswer(optionIndex)}
            style={[
              quizQuestionStyles.option,
              answered && isCorrect && quizQuestionStyles.optionCorrect,
              answered &&
                isPicked &&
                !isCorrect &&
                quizQuestionStyles.optionIncorrect,
            ]}
          >
            <Text style={quizQuestionStyles.optionText}>{option}</Text>
          </Pressable>
        );
      })}
      {answered ? (
        <>
          <Text style={quizQuestionStyles.feedback}>
            {answer === question.correctIndex
              ? messages.quizCorrect
              : interpolate(messages.quizIncorrect, { answer: correctOption })}
          </Text>
          {question.explanation ? (
            <Text style={quizQuestionStyles.explanation}>
              {question.explanation}
            </Text>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
