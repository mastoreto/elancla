import type { QuizAttemptDto } from '@ancla/contracts';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { challengeApi } from '../../../../api';
import { useParticipant } from '../../../../context';
import type { AppMessages } from '../../../../i18n';
import { challengeColors, radii } from '../../../../theme';
import { QuizGate, QuizOpen, QuizResult } from './components';

interface DevotionalQuizProps {
  day: number;
  locale: string;
  messages: AppMessages;
}

type QuizScreen =
  | { phase: 'loading' }
  | { phase: 'gate'; resuming: boolean; starting: boolean; failed: boolean }
  | { phase: 'open'; quiz: Extract<QuizAttemptDto, { status: 'open' }> }
  | {
      phase: 'result';
      result: Extract<QuizAttemptDto, { status: 'submitted' }>['result'];
    };

const devotionalQuizStyles = StyleSheet.create({
  container: {
    gap: 20,
    borderRadius: radii.card,
    backgroundColor: challengeColors.amber,
    padding: 20,
  },
  title: { color: challengeColors.ink, fontSize: 22, fontWeight: '800' },
  intro: { color: challengeColors.ink, fontSize: 15, lineHeight: 22 },
});

/**
 * The quiz of a day, graded on the server (plan 1.14): a warning before it starts, the questions
 * without answers while it is open, and the result with the corrections once it is sent.
 */
export function DevotionalQuiz({
  day,
  locale,
  messages,
}: DevotionalQuizProps): React.JSX.Element {
  const { participant: text } = messages;
  const { refresh } = useParticipant();
  const [screen, setScreen] = useState<QuizScreen>({ phase: 'loading' });

  const show = useCallback((quiz: QuizAttemptDto) => {
    if (quiz.status === 'open') setScreen({ phase: 'open', quiz });
    else if (quiz.status === 'submitted')
      setScreen({ phase: 'result', result: quiz.result });
  }, []);

  useEffect(() => {
    let cancelled = false;
    challengeApi
      .loadQuiz(day)
      .then((quiz) => {
        if (cancelled) return;
        if (quiz.status === 'submitted') show(quiz);
        else
          setScreen({
            phase: 'gate',
            resuming: quiz.status === 'open',
            starting: false,
            failed: false,
          });
      })
      .catch(() => {
        if (!cancelled)
          setScreen({
            phase: 'gate',
            resuming: false,
            starting: false,
            failed: true,
          });
      });
    return () => {
      cancelled = true;
    };
  }, [day, show]);

  const start = useCallback(async () => {
    setScreen((current) =>
      current.phase === 'gate'
        ? { ...current, starting: true, failed: false }
        : current
    );
    try {
      const quiz = await challengeApi.startQuiz(day, locale);
      if (quiz) show(quiz);
    } catch {
      setScreen({
        phase: 'gate',
        resuming: false,
        starting: false,
        failed: true,
      });
    }
  }, [day, locale, show]);

  const graded = useCallback(
    (quiz: QuizAttemptDto | null) => {
      if (quiz) show(quiz);
      // Sending the quiz marks the day read and adds its points: bring the progress up to date.
      void refresh();
    },
    [show, refresh]
  );

  return (
    <View style={devotionalQuizStyles.container}>
      <Text accessibilityRole="header" style={devotionalQuizStyles.title}>
        {text.quizTitle}
      </Text>
      <Text style={devotionalQuizStyles.intro}>{text.quizIntro}</Text>
      {screen.phase === 'gate' ? (
        <QuizGate
          failed={screen.failed}
          messages={text}
          onStart={() => void start()}
          resuming={screen.resuming}
          starting={screen.starting}
        />
      ) : null}
      {screen.phase === 'open' ? (
        <QuizOpen
          locale={locale}
          messages={text}
          onGraded={graded}
          quiz={screen.quiz}
        />
      ) : null}
      {screen.phase === 'result' ? (
        <QuizResult locale={locale} messages={text} result={screen.result} />
      ) : null}
    </View>
  );
}
