import { Pressable, StyleSheet, Text, View } from 'react-native';
import { challengeColors, radii } from '../../../../../../theme';
import { interpolate } from '../../../../../../utils/interpolate';

interface QuizQuestionProps {
  index: number;
  prompt: string;
  /** What a correct answer is worth, already worded ("Worth 7 points"). */
  worth?: string;
  options: readonly string[];
  /** The option picked, or `null` while unanswered. */
  selected: number | null;
  /** Present while answering; a graded question cannot be changed. */
  onSelect?: (choice: number) => void;
  /** Present once the server graded the quiz: reveals the answer and the explanation. */
  grade?: { correctIndex: number; explanation?: string };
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
  optionSelected: { backgroundColor: challengeColors.sun },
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
  worth: { color: challengeColors.bark, fontSize: 13, fontWeight: '700' },
  explanation: { color: challengeColors.bark, fontSize: 14, lineHeight: 20 },
});

/**
 * One multiple-choice question of a server-graded quiz (plan 1.14). While answering it only marks
 * the picked option; the correct answer and its explanation show once the server graded the quiz.
 */
export function QuizQuestion({
  index,
  prompt,
  worth,
  options,
  selected,
  onSelect,
  grade,
  messages,
}: QuizQuestionProps): React.JSX.Element {
  const correctOption = grade ? (options[grade.correctIndex] ?? '') : '';
  return (
    <View style={quizQuestionStyles.container}>
      <Text style={quizQuestionStyles.prompt}>
        {index + 1}. {prompt}
      </Text>
      {worth ? <Text style={quizQuestionStyles.worth}>{worth}</Text> : null}
      {options.map((option, optionIndex) => {
        const isCorrect = grade?.correctIndex === optionIndex;
        const isPicked = optionIndex === selected;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !onSelect, selected: isPicked }}
            disabled={!onSelect}
            key={option}
            onPress={() => onSelect?.(optionIndex)}
            style={[
              quizQuestionStyles.option,
              !grade && isPicked && quizQuestionStyles.optionSelected,
              grade && isCorrect && quizQuestionStyles.optionCorrect,
              grade &&
                isPicked &&
                !isCorrect &&
                quizQuestionStyles.optionIncorrect,
            ]}
          >
            <Text style={quizQuestionStyles.optionText}>{option}</Text>
          </Pressable>
        );
      })}
      {grade ? (
        <>
          <Text style={quizQuestionStyles.feedback}>
            {selected === grade.correctIndex
              ? messages.quizCorrect
              : interpolate(messages.quizIncorrect, { answer: correctOption })}
          </Text>
          {grade.explanation ? (
            <Text style={quizQuestionStyles.explanation}>
              {grade.explanation}
            </Text>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
