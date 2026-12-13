import type { PublicDevotionalDto } from '@ancla/contracts';
import {
  CORRECT_ANSWER_POINTS,
  QUIZ_POINTS,
  READING_POINTS,
} from '@ancla/contracts/challenges/challengeScore';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../../../components/ui';
import { useMessages } from '../../../../hooks';
import { challengeColors, font, shadows } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';
import { pluralize } from '../../../../utils/pluralize';
import { useDaySave } from '../../hooks/useDaySave';
import { QuizFeedback } from '../QuizFeedback';
import { QuizHeader } from '../QuizHeader';
import { QuizOption, type QuizOptionState } from '../QuizOption';
import { QuizResult } from '../QuizResult';

const LETTERS = 'ABCDEF';

interface QuizViewProps {
  devotional: PublicDevotionalDto;
}

const quizViewStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: challengeColors.paper },
  main: { gap: 12, marginTop: -76, paddingHorizontal: 16 },
  card: {
    gap: 10,
    marginBottom: 8,
    borderRadius: 28,
    backgroundColor: challengeColors.surface,
    paddingHorizontal: 22,
    paddingVertical: 24,
    ...shadows.float,
  },
  context: { ...font.bold, color: challengeColors.bark, fontSize: 13 },
  prompt: {
    ...font.extrabold,
    color: challengeColors.ink,
    fontSize: 22,
    lineHeight: 30,
  },
  next: { marginTop: 6 },
  hint: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 20,
    paddingHorizontal: 8,
  },
  error: {
    ...font.bold,
    color: challengeColors.ember,
    fontSize: 14,
    textAlign: 'center',
  },
});

const firstUnanswered = (answers: readonly (number | null)[]): number => {
  const index = answers.indexOf(null);
  return index === -1 ? answers.length : index;
};

/** The quiz one question at a time (Quiz, QuizRespuesta) and its result (QuizResultado); graded on the device (D-62). */
export function QuizView({ devotional }: QuizViewProps): React.JSX.Element {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { locale, messages } = useMessages();
  const { quiz: text, participant } = messages;
  const questions = devotional.quiz ?? [];
  const day = useDaySave(devotional.day);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    questions.map((_, index) => day.savedAnswers?.[index] ?? null)
  );
  const [current, setCurrent] = useState(() => firstUnanswered(answers));

  // Saved answers can arrive after the screen (the progress loads late): open on the result.
  const saved = day.savedAnswers;
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the saved answers arrive
  useEffect(() => {
    if (!saved || answers.some((answer) => answer !== null)) return;
    const restored = questions.map((_, index) => saved[index] ?? null);
    setAnswers(restored);
    setCurrent(firstUnanswered(restored));
  }, [saved]);

  const right = questions.filter(
    (question, index) => answers[index] === question.correctIndex
  ).length;
  const close = () =>
    router.canGoBack() ? router.back() : router.navigate('/');

  if (current >= questions.length) {
    const lines = [
      ...(devotional.kind === 'article' && day.isRead
        ? [{ label: text.pointsReading, points: READING_POINTS }]
        : []),
      { label: text.pointsAnswered, points: QUIZ_POINTS },
      {
        label: interpolate(
          pluralize(locale, right, {
            one: text.pointsCorrectOne,
            other: text.pointsCorrect,
          }),
          { count: right }
        ),
        points: right * CORRECT_ANSWER_POINTS,
      },
    ];
    return (
      <QuizResult
        heading={
          right * 2 >= questions.length ? text.resultGood : text.resultDone
        }
        labels={{
          close: text.close,
          ranking: text.seeRanking,
          done: text.done,
        }}
        lines={lines}
        review={questions.map((question, index) => {
          const picked = answers[index];
          const isRight = picked === question.correctIndex;
          const correct = question.options[question.correctIndex] ?? '';
          return {
            question: question.prompt,
            right: isRight,
            answer: isRight
              ? correct
              : interpolate(text.chose, {
                  picked:
                    picked === null ? '—' : (question.options[picked] ?? ''),
                  answer: correct,
                }),
          };
        })}
        reviewTitle={text.review}
        score={interpolate(participant.quizScore, {
          right,
          total: questions.length,
        })}
        title={interpolate(text.resultTitle, { day: devotional.day })}
        totalLabel={text.pointsTotal}
      />
    );
  }

  const question = questions[current];
  const picked = answers[current] ?? null;
  const answered = picked !== null;
  const isRight = picked === question?.correctIndex;
  const isLast = current === questions.length - 1;

  function pick(choice: number): void {
    const next = answers.map((value, index) =>
      index === current ? choice : value
    );
    setAnswers(next);
    if (next.every((value) => value !== null)) void day.save(next as number[]);
  }

  const optionState = (index: number): QuizOptionState => {
    if (!answered || !question) return 'idle';
    if (index === question.correctIndex) return 'correct';
    return index === picked ? 'wrong' : 'dimmed';
  };
  const optionTag = (index: number): string | undefined => {
    if (!answered || !question) return undefined;
    if (index === picked) return text.yourAnswer;
    return index === question.correctIndex ? text.correctTag : undefined;
  };

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: bottom + 32 }}
      style={quizViewStyles.container}
    >
      <QuizHeader
        closeLabel={text.close}
        filled={current + 1}
        onClose={close}
        points={interpolate(text.pointsPill, { points: CORRECT_ANSWER_POINTS })}
        title={interpolate(text.questionOf, {
          current: current + 1,
          total: questions.length,
        })}
        total={questions.length}
      />
      {question ? (
        <View style={quizViewStyles.main}>
          <View style={quizViewStyles.card}>
            <Text style={quizViewStyles.context}>
              {interpolate(messages.day, { day: devotional.day })} ·{' '}
              {devotional.title}
            </Text>
            <Text accessibilityRole="header" style={quizViewStyles.prompt}>
              {question.prompt}
            </Text>
          </View>
          {question.options.map((option, index) => (
            <QuizOption
              key={option}
              letter={LETTERS[index] ?? ''}
              onPress={() => pick(index)}
              state={optionState(index)}
              tag={optionTag(index)}
              text={option}
            />
          ))}
          {answered ? (
            <>
              <QuizFeedback
                lines={[
                  ...(isRight
                    ? []
                    : [
                        interpolate(participant.quizIncorrect, {
                          answer: question.options[question.correctIndex] ?? '',
                        }),
                      ]),
                  ...(question.explanation ? [question.explanation] : []),
                ]}
                right={isRight}
                title={
                  isRight
                    ? interpolate(text.correct, {
                        points: CORRECT_ANSWER_POINTS,
                      })
                    : text.incorrect
                }
              />
              {day.failed ? (
                <Text style={quizViewStyles.error}>
                  {participant.saveError}
                </Text>
              ) : null}
              <View style={quizViewStyles.next}>
                <Button
                  icon="arrowRight"
                  label={isLast ? text.seeResult : text.nextQuestion}
                  loading={isLast && day.saving}
                  onPress={() => {
                    if (isLast && day.failed)
                      void day.save(answers as number[]);
                    else setCurrent((index) => index + 1);
                  }}
                  variant="sun"
                />
              </View>
            </>
          ) : (
            <Text style={quizViewStyles.hint}>{text.hint}</Text>
          )}
        </View>
      ) : null}
    </ScrollView>
  );
}
