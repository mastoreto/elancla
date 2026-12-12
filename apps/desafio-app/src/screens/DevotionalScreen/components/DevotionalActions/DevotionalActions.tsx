import type { DevotionalQuiz } from '@ancla/contracts';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../../../../components/ui';
import { useParticipant } from '../../../../context';
import type { AppMessages } from '../../../../i18n';
import { challengeColors, radii } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';
import { QuizQuestion } from '../QuizQuestion';

interface DevotionalActionsProps {
  day: number;
  kind: 'article' | 'quiz';
  quiz: DevotionalQuiz | null;
  messages: AppMessages;
}

const devotionalActionsStyles = StyleSheet.create({
  container: { gap: 20 },
  quizBox: {
    gap: 20,
    borderRadius: radii.card,
    backgroundColor: challengeColors.amber,
    padding: 20,
  },
  quizTitle: { color: challengeColors.ink, fontSize: 22, fontWeight: '800' },
  quizIntro: { color: challengeColors.ink, fontSize: 15, lineHeight: 22 },
  score: { color: challengeColors.ink, fontSize: 16, fontWeight: '800' },
  read: { color: challengeColors.bark, fontSize: 16, fontWeight: '800' },
  error: { color: challengeColors.ember, fontSize: 15, fontWeight: '700' },
});

/**
 * Marks the day as read and grades the quiz on the device (D-62: the answer travels with the
 * question; the points come from the API). Finishing the quiz also marks the day as read.
 */
export function DevotionalActions({
  day,
  kind,
  quiz,
  messages,
}: DevotionalActionsProps): React.JSX.Element {
  const { participant: text } = messages;
  const { progress, markRead } = useParticipant();
  const questions = quiz ?? [];
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    questions.map(() => null)
  );
  const [isRead, setIsRead] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const entry = progress?.entries.find((item) => item.day === day);
  // Restore what the device already saved for this day (a read day and its answers).
  useEffect(() => {
    if (!entry) return;
    setIsRead(true);
    if (entry.quizAnswers)
      setAnswers(
        (quiz ?? []).map((_, index) => entry.quizAnswers?.[index] ?? null)
      );
  }, [entry, quiz]);

  const allAnswered = questions.length > 0 && answers.every((a) => a !== null);

  async function save(finalAnswers: (number | null)[]): Promise<void> {
    setSaving(true);
    setFailed(false);
    try {
      const complete =
        questions.length > 0 && finalAnswers.every((answer) => answer !== null);
      await markRead(day, complete ? (finalAnswers as number[]) : undefined);
      setIsRead(true);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  function answer(questionIndex: number, choice: number): void {
    const next = answers.map((value, index) =>
      index === questionIndex ? choice : value
    );
    setAnswers(next);
    if (next.every((value) => value !== null)) void save(next);
  }

  const right = questions.filter(
    (question, index) => answers[index] === question.correctIndex
  ).length;
  // A quiz day has no button until it is answered; a failed save brings it back to retry.
  const showButton = !isRead && (kind === 'article' || failed);

  return (
    <View style={devotionalActionsStyles.container}>
      {questions.length > 0 ? (
        <View style={devotionalActionsStyles.quizBox}>
          <Text
            accessibilityRole="header"
            style={devotionalActionsStyles.quizTitle}
          >
            {text.quizTitle}
          </Text>
          <Text style={devotionalActionsStyles.quizIntro}>
            {text.quizIntro}
          </Text>
          {questions.map((question, index) => (
            <QuizQuestion
              answer={answers[index] ?? null}
              index={index}
              key={question.prompt}
              messages={text}
              onAnswer={(choice) => answer(index, choice)}
              question={question}
            />
          ))}
          {allAnswered ? (
            <Text style={devotionalActionsStyles.score}>
              {interpolate(text.quizScore, { right, total: questions.length })}
            </Text>
          ) : null}
        </View>
      ) : null}
      {isRead ? (
        <Text style={devotionalActionsStyles.read}>✓ {text.read}</Text>
      ) : null}
      {failed ? (
        <Text style={devotionalActionsStyles.error}>{text.saveError}</Text>
      ) : null}
      {showButton ? (
        <Button
          label={saving ? text.marking : text.markRead}
          loading={saving}
          onPress={() => void save(answers)}
        />
      ) : null}
    </View>
  );
}
