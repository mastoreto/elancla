import type { QuizResultDto } from '@ancla/contracts';
import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { StyleSheet, Text, View } from 'react-native';
import type { AppMessages } from '../../../../../../i18n';
import { challengeColors } from '../../../../../../theme';
import { interpolate } from '../../../../../../utils/interpolate';
import { QuizQuestion } from '../QuizQuestion';

interface QuizResultProps {
  result: QuizResultDto;
  locale: string;
  messages: AppMessages['participant'];
}

const quizResultStyles = StyleSheet.create({
  container: { gap: 20 },
  level: {
    color: challengeColors.ember,
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  score: { color: challengeColors.ink, fontSize: 16, fontWeight: '800' },
  detail: { color: challengeColors.bark, fontSize: 15, fontWeight: '700' },
});

/** The quiz as the server graded it: each answer with its correction and explanation. */
export function QuizResult({
  result,
  locale,
  messages,
}: QuizResultProps): React.JSX.Element {
  return (
    <View style={quizResultStyles.container}>
      <Text style={quizResultStyles.level}>
        {interpolate(messages.quizLevel, { level: result.level })}
      </Text>
      {result.questions.map((question, index) => (
        <QuizQuestion
          grade={{
            correctIndex: question.correctIndex,
            explanation: question.explanation,
          }}
          index={index}
          key={question.prompt}
          messages={messages}
          options={question.options}
          prompt={question.prompt}
          selected={question.answer}
          worth={interpolate(messages.quizQuestionWorth, {
            points: formatPoints(question.points, locale),
          })}
        />
      ))}
      <Text style={quizResultStyles.score}>
        {interpolate(messages.quizScore, {
          right: result.correctCount,
          total: result.total,
        })}
      </Text>
      <Text style={quizResultStyles.detail}>
        {interpolate(messages.quizPoints, {
          points: formatPoints(result.points, locale),
        })}
      </Text>
      {result.leaves > 0 ? (
        <Text style={quizResultStyles.detail}>
          {interpolate(messages.quizPenaltyNote, {
            penalty: formatPoints(result.penaltyPoints, locale),
          })}
        </Text>
      ) : null}
    </View>
  );
}
