import type { QuizAttemptDto } from '@ancla/contracts';
import { QUIZ_LEAVE_PENALTY } from '@ancla/contracts';
import {
  formatCountdown,
  formatPoints,
} from '@ancla/contracts/challenges/quizFairPlay';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { challengeApi } from '../../../../../../api';
import { Button } from '../../../../../../components/ui';
import type { AppMessages } from '../../../../../../i18n';
import { challengeColors, radii } from '../../../../../../theme';
import { interpolate } from '../../../../../../utils/interpolate';
import { useCountdown, useLeaveWatcher } from '../../hooks';
import { QuizQuestion } from '../QuizQuestion';

type OpenQuiz = Extract<QuizAttemptDto, { status: 'open' }>;

interface QuizOpenProps {
  quiz: OpenQuiz;
  locale: string;
  messages: AppMessages['participant'];
  /** The server graded the quiz. */
  onGraded: (graded: QuizAttemptDto | null) => void;
}

const SCREEN_CAPTURE_KEY = 'quiz';
const MS_PER_SECOND = 1000;

const quizOpenStyles = StyleSheet.create({
  container: { gap: 20 },
  level: {
    color: challengeColors.ember,
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  timer: { color: challengeColors.bark, fontSize: 16, fontWeight: '800' },
  leftWarning: {
    borderRadius: radii.card,
    backgroundColor: challengeColors.ember,
    padding: 14,
  },
  leftWarningText: { color: challengeColors.paper, fontWeight: '700' },
  error: { color: challengeColors.ember, fontSize: 15, fontWeight: '700' },
});

/**
 * An open quiz: the questions without answers, the time left and the leaves counted. The screen
 * cannot be captured while it is open, so the questions are not shared (FLAG_SECURE).
 */
export function QuizOpen({
  quiz,
  locale,
  messages,
  onGraded,
}: QuizOpenProps): React.JSX.Element {
  usePreventScreenCapture(SCREEN_CAPTURE_KEY);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    quiz.questions.map(() => null)
  );
  const [leaves, setLeaves] = useState(quiz.leaves);
  const [showLeftWarning, setShowLeftWarning] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [deadline] = useState(
    () => Date.now() + quiz.remainingSeconds * MS_PER_SECOND
  );
  // Leaves are sent one after the other, and sending the answers waits for them.
  const pending = useRef<Promise<unknown>>(Promise.resolve());
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const closed = useRef(false);
  // The clock sends the answers once; if that fails the participant sends them by hand.
  const clockSent = useRef(false);

  const send = useCallback(
    async (fromTimeUp: boolean) => {
      if (closed.current) return;
      closed.current = true;
      setSending(true);
      setFailed(false);
      setTimeUp(fromTimeUp);
      try {
        await pending.current;
        onGraded(
          await challengeApi.submitQuiz(quiz.attemptId, answersRef.current)
        );
      } catch {
        // Nothing was graded: the participant can try sending again.
        closed.current = false;
        setFailed(true);
      } finally {
        setSending(false);
      }
    },
    [quiz.attemptId, onGraded]
  );

  const left = useCountdown(deadline, !sending, () => {
    if (clockSent.current) return;
    clockSent.current = true;
    void send(true);
  });

  useLeaveWatcher(!sending, () => {
    pending.current = pending.current
      .then(() => challengeApi.leaveQuiz(quiz.attemptId))
      .then((leave) => {
        if (!leave) return;
        setLeaves(leave.leaves);
        setShowLeftWarning(true);
      })
      // A closed attempt has nothing left to record; sending the answers will say so.
      .catch(() => undefined);
  });

  const text = messages;
  return (
    <View style={quizOpenStyles.container}>
      <Text style={quizOpenStyles.level}>
        {interpolate(text.quizLevel, { level: quiz.level })}
      </Text>
      <Text style={quizOpenStyles.timer}>
        {interpolate(text.quizTimeLeft, { time: formatCountdown(left) })}
      </Text>
      {showLeftWarning ? (
        <View accessibilityRole="alert" style={quizOpenStyles.leftWarning}>
          <Text style={quizOpenStyles.leftWarningText}>
            {interpolate(text.quizLeftWarning, {
              penalty: formatPoints(QUIZ_LEAVE_PENALTY, locale),
              total: formatPoints(leaves * QUIZ_LEAVE_PENALTY, locale),
            })}
          </Text>
        </View>
      ) : null}
      {timeUp ? (
        <Text style={quizOpenStyles.error}>{text.quizTimeUp}</Text>
      ) : null}
      {quiz.questions.map((question, index) => (
        <QuizQuestion
          index={index}
          key={question.prompt}
          messages={text}
          onSelect={
            sending
              ? undefined
              : (choice) =>
                  setAnswers((current) =>
                    current.map((value, at) => (at === index ? choice : value))
                  )
          }
          options={question.options}
          prompt={question.prompt}
          selected={answers[index] ?? null}
          worth={interpolate(text.quizQuestionWorth, {
            points: formatPoints(question.points, locale),
          })}
        />
      ))}
      {failed ? (
        <Text style={quizOpenStyles.error}>{text.quizLoadError}</Text>
      ) : null}
      <Button
        disabled={sending || answers.every((answer) => answer === null)}
        label={sending ? text.quizSubmitting : text.quizSubmit}
        loading={sending}
        onPress={() => void send(false)}
      />
    </View>
  );
}
