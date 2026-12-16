import type {
  FairPlayNoticeDto,
  PublicDevotionalDto,
  QuizAttemptDto,
  QuizResultDto,
  QuizResultQuestionDto,
} from '@ancla/contracts';
import {
  QUIZ_LEAVE_PENALTY,
  QUIZ_POINTS,
  QUIZ_QUESTIONS_PER_ATTEMPT,
  QUIZ_TIME_LIMIT_SECONDS,
} from '@ancla/contracts';
import {
  formatCountdown,
  formatPoints,
} from '@ancla/contracts/challenges/quizFairPlay';
import { graceNoticeKind } from '@ancla/contracts/challenges/streakGrace';
import { useRouter } from 'expo-router';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { challengeApi } from '../../../../api';
import { GraceNotice } from '../../../../components/GraceNotice';
import { Button, StateMessage } from '../../../../components/ui';
import { useChallengeContent, useParticipant } from '../../../../context';
import { useMessages } from '../../../../hooks';
import { challengeColors, font, shadows } from '../../../../theme';
import { editionProgress } from '../../../../utils/editionProgress';
import { interpolate } from '../../../../utils/interpolate';
import { pluralize } from '../../../../utils/pluralize';
import { useCountdown } from '../../hooks/useCountdown';
import { useLeaveWatcher } from '../../hooks/useLeaveWatcher';
import { QuizFeedback } from '../QuizFeedback';
import { QuizGate } from '../QuizGate';
import { QuizHeader } from '../QuizHeader';
import { QuizOpenAnswer } from '../QuizOpenAnswer';
import { QuizOption } from '../QuizOption';
import { QuizResult } from '../QuizResult';

const LETTERS = 'ABCDEF';
const SCREEN_CAPTURE_KEY = 'quiz';
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;

type OpenQuiz = Extract<QuizAttemptDto, { status: 'open' }>;

type Phase =
  | { name: 'loading' }
  | {
      name: 'gate';
      resuming: boolean;
      starting: boolean;
      failed: boolean;
      /** The church's notice (plan 1.15); absent = the default one. */
      fairPlay?: FairPlayNoticeDto;
    }
  | { name: 'open'; quiz: OpenQuiz }
  | { name: 'result'; result: QuizResultDto };

interface QuizViewProps {
  devotional: PublicDevotionalDto;
}

/** What a question gave: a written answer by its own grade, a pick by its worth when right. */
const pointsOf = (question: QuizResultQuestionDto): number => {
  if (question.kind === 'open') return question.open?.pointsEarned ?? 0;
  return question.answer !== null && question.answer === question.correctIndex
    ? question.points
    : 0;
};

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
  worth: { ...font.extrabold, color: challengeColors.ember, fontSize: 13 },
  prompt: {
    ...font.extrabold,
    color: challengeColors.ink,
    fontSize: 22,
    lineHeight: 30,
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  action: { flex: 1 },
  error: {
    ...font.bold,
    color: challengeColors.ember,
    fontSize: 14,
    textAlign: 'center',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: challengeColors.paper,
  },
});

/**
 * The day's quiz, graded on the server (plan 1.14): a warning first, then one question at a time
 * against the clock (leaving the app costs points), then the server's result with the corrections.
 * The screen cannot be captured while the quiz is open.
 */
export function QuizView({ devotional }: QuizViewProps): React.JSX.Element {
  const router = useRouter();
  const { locale, messages } = useMessages();
  const { quiz: text, participant } = messages;
  const { refresh, progress } = useParticipant();
  const { state } = useChallengeContent();
  const [phase, setPhase] = useState<Phase>({ name: 'loading' });
  const close = () =>
    router.canGoBack() ? router.back() : router.navigate('/');
  const context = `${interpolate(messages.day, { day: devotional.day })} · ${devotional.title}`;
  const points = (value: number) => formatPoints(value, locale);
  // A late day says what it is worth before it starts: the grace save, or half points.
  const standing = editionProgress(
    state.status === 'ready' ? state.challenge.devotionals : [],
    progress
  );
  const lateDay =
    standing.dailyRelease &&
    devotional.day < standing.days.latestAvailableDay &&
    !standing.readDays.has(devotional.day);
  const graceKind = lateDay
    ? graceNoticeKind(standing.grace, devotional.day)
    : null;

  const show = useCallback((quiz: QuizAttemptDto | null) => {
    if (quiz?.status === 'open') setPhase({ name: 'open', quiz });
    else if (quiz?.status === 'submitted')
      setPhase({ name: 'result', result: quiz.result });
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `start` only reads the day and the language, which are fixed for this screen
  useEffect(() => {
    let cancelled = false;
    challengeApi
      .loadQuiz(devotional.day)
      .then((quiz) => {
        if (cancelled) return;
        if (quiz.status === 'submitted') show(quiz);
        // With the church's notice off the quiz starts right away; its rules still apply.
        else if (
          quiz.status === 'not_started' &&
          quiz.fairPlay?.enabled === false
        )
          void start();
        else
          setPhase({
            name: 'gate',
            resuming: quiz.status === 'open',
            starting: false,
            failed: false,
            fairPlay: quiz.status === 'not_started' ? quiz.fairPlay : undefined,
          });
      })
      .catch(() => {
        if (!cancelled)
          setPhase({
            name: 'gate',
            resuming: false,
            starting: false,
            failed: true,
          });
      });
    return () => {
      cancelled = true;
    };
  }, [devotional.day, show]);

  async function start(): Promise<void> {
    setPhase((current) =>
      current.name === 'gate'
        ? { ...current, starting: true, failed: false }
        : current
    );
    try {
      show(await challengeApi.startQuiz(devotional.day, locale));
    } catch {
      setPhase({
        name: 'gate',
        resuming: false,
        starting: false,
        failed: true,
      });
    }
  }

  if (phase.name === 'loading') {
    return (
      <View style={quizViewStyles.loading}>
        <StateMessage loading={messages.loading} />
      </View>
    );
  }

  if (phase.name === 'gate') {
    const questions = QUIZ_QUESTIONS_PER_ATTEMPT;
    return (
      <QuizGate
        context={context}
        facts={[
          interpolate(
            pluralize(locale, questions, {
              one: text.factQuestionsOne,
              other: text.factQuestions,
            }),
            {
              count: questions,
            }
          ),
          interpolate(text.factMinutes, {
            minutes: QUIZ_TIME_LIMIT_SECONDS / SECONDS_PER_MINUTE,
          }),
        ]}
        labels={{
          close: text.close,
          title: participant.quizWarningTitle,
          warning: phase.fairPlay?.message ?? participant.quizWarning,
          start: participant.quizStart,
          starting: participant.quizStarting,
          resume: phase.resuming ? participant.quizResumeNote : undefined,
          error: phase.failed ? participant.quizLoadError : undefined,
        }}
        notice={
          graceKind ? (
            <GraceNotice
              text={messages.grace[graceKind]}
              title={messages.grace.title}
            />
          ) : undefined
        }
        onClose={close}
        onStart={() => void start()}
        starting={phase.starting}
      />
    );
  }

  if (phase.name === 'open') {
    return (
      <OpenQuizView
        context={context}
        onClose={close}
        onGraded={(quiz) => {
          show(quiz);
          // Sending the quiz marks the day read and adds its points.
          void refresh();
        }}
        quiz={phase.quiz}
      />
    );
  }

  const { result } = phase;
  const answered = result.questions.some((question) =>
    question.kind === 'open'
      ? (question.open?.text ?? '') !== ''
      : question.answer !== null
  );
  // The hits' worth by their own level (and a written answer by its grade), as the server adds
  // them; the penalty shown is what it took off before the floor at 0, so the lines add up to the
  // server's total.
  const correctPoints = result.questions.reduce(
    (sum, question) => sum + pointsOf(question),
    0
  );
  const gross = answered ? QUIZ_POINTS + correctPoints : 0;
  const penaltyShown = Math.min(result.penaltyPoints, gross);
  // A halved day (late, after the grace save was spent): what halving took off, so the lines add up.
  const halvedAway = result.halved ? gross - penaltyShown - result.points : 0;
  return (
    <QuizResult
      formatPoints={points}
      heading={
        result.correctCount * 2 >= result.total
          ? text.resultGood
          : text.resultDone
      }
      labels={{ close: text.close, ranking: text.seeRanking, done: text.done }}
      lines={[
        ...(answered
          ? [{ label: text.pointsAnswered, points: QUIZ_POINTS }]
          : []),
        {
          label: interpolate(
            pluralize(locale, result.correctCount, {
              one: text.pointsCorrectOne,
              other: text.pointsCorrect,
            }),
            { count: result.correctCount }
          ),
          points: correctPoints,
        },
        ...(penaltyShown > 0
          ? [{ label: text.pointsPenalty, points: -penaltyShown }]
          : []),
        ...(halvedAway > 0
          ? [{ label: messages.grace.quizHalved, points: -halvedAway }]
          : []),
      ]}
      review={result.questions.map((question) => {
        if (question.kind === 'open') {
          return {
            question: question.prompt,
            right: question.open?.verdict === 'ALIGNED',
            answer: openReview(question, text, points),
          };
        }
        const right = question.answer === question.correctIndex;
        const correct = question.options[question.correctIndex] ?? '';
        const answer = right
          ? correct
          : interpolate(text.chose, {
              picked:
                question.answer === null
                  ? '—'
                  : (question.options[question.answer] ?? ''),
              answer: correct,
            });
        return {
          question: question.prompt,
          right,
          answer: question.explanation
            ? `${answer}\n${question.explanation}`
            : answer,
        };
      })}
      reviewTitle={text.review}
      score={interpolate(participant.quizScore, {
        right: result.correctCount,
        total: result.total,
      })}
      title={interpolate(text.resultTitle, { day: devotional.day })}
      total={result.points}
      totalLabel={text.pointsTotal}
    />
  );
}

interface OpenQuizViewProps {
  quiz: OpenQuiz;
  context: string;
  onClose: () => void;
  onGraded: (quiz: QuizAttemptDto | null) => void;
}

/** One question at a time against the server's clock; leaving the app is recorded as a leave. */
function OpenQuizView({
  quiz,
  context,
  onClose,
  onGraded,
}: OpenQuizViewProps): React.JSX.Element {
  usePreventScreenCapture(SCREEN_CAPTURE_KEY);
  const { bottom } = useSafeAreaInsets();
  const { locale, messages } = useMessages();
  const { quiz: text, participant } = messages;
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    quiz.questions.map(() => null)
  );
  const [written, setWritten] = useState<string[]>(() =>
    quiz.questions.map(() => '')
  );
  const [current, setCurrent] = useState(0);
  const [leaves, setLeaves] = useState(quiz.leaves);
  const [leftWarning, setLeftWarning] = useState(quiz.leaves > 0);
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
  const writtenRef = useRef(written);
  writtenRef.current = written;
  const closed = useRef(false);
  const clockSent = useRef(false);
  const hasOpenQuestion = quiz.questions.some((item) => item.kind === 'open');

  async function send(fromTimeUp: boolean): Promise<void> {
    if (closed.current) return;
    closed.current = true;
    setSending(true);
    setFailed(false);
    setTimeUp(fromTimeUp);
    try {
      await pending.current;
      onGraded(
        await challengeApi.submitQuiz(
          quiz.attemptId,
          answersRef.current,
          hasOpenQuestion
            ? writtenRef.current.map((text) => text.trim() || null)
            : undefined
        )
      );
    } catch {
      // Nothing was graded: the participant can send again.
      closed.current = false;
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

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
        setLeftWarning(true);
      })
      // A closed attempt has nothing left to record; sending the answers will say so.
      .catch(() => undefined);
  });

  const question = quiz.questions[current];
  const picked = answers[current] ?? null;
  const isLast = current === quiz.questions.length - 1;
  // After time ran out or a send failed, sending again is always one tap away.
  const canSendNow = isLast || timeUp || failed;
  const points = (value: number) => formatPoints(value, locale);

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: bottom + 32 }}
      style={quizViewStyles.container}
    >
      <QuizHeader
        closeLabel={text.close}
        filled={current + 1}
        onClose={onClose}
        points={formatCountdown(left)}
        pointsLabel={interpolate(participant.quizTimeLeft, {
          time: formatCountdown(left),
        })}
        title={interpolate(text.questionOf, {
          current: current + 1,
          total: quiz.questions.length,
        })}
        total={quiz.questions.length}
      />
      {question ? (
        <View style={quizViewStyles.main}>
          <View style={quizViewStyles.card}>
            <Text style={quizViewStyles.context}>{context}</Text>
            <Text style={quizViewStyles.worth}>
              {interpolate(text.levelWorth, {
                level: question.level,
                points: points(question.points),
              })}
            </Text>
            <Text accessibilityRole="header" style={quizViewStyles.prompt}>
              {question.prompt}
            </Text>
          </View>
          {question.kind === 'open' ? (
            <QuizOpenAnswer
              disabled={sending}
              hint={text.openHint}
              label={text.openLabel}
              onChange={(value) =>
                setWritten((values) =>
                  values.map((item, at) => (at === current ? value : item))
                )
              }
              placeholder={text.openPlaceholder}
              question={question.prompt}
              value={written[current] ?? ''}
            />
          ) : null}
          {question.options.map((option, index) => (
            <QuizOption
              key={option}
              letter={LETTERS[index] ?? ''}
              onPress={() =>
                setAnswers((values) =>
                  values.map((value, at) => (at === current ? index : value))
                )
              }
              state={
                sending ? 'dimmed' : picked === index ? 'selected' : 'idle'
              }
              text={option}
            />
          ))}
          {leftWarning ? (
            <QuizFeedback
              lines={[
                interpolate(participant.quizLeftWarning, {
                  penalty: points(QUIZ_LEAVE_PENALTY),
                  total: points(leaves * QUIZ_LEAVE_PENALTY),
                }),
              ]}
              right={false}
              title={text.leftTitle}
            />
          ) : null}
          {timeUp ? (
            <Text style={quizViewStyles.error}>{participant.quizTimeUp}</Text>
          ) : null}
          {failed ? (
            <Text style={quizViewStyles.error}>
              {participant.quizLoadError}
            </Text>
          ) : null}
          <View style={quizViewStyles.actions}>
            {current > 0 ? (
              <View style={quizViewStyles.action}>
                <Button
                  disabled={sending}
                  label={text.previousQuestion}
                  onPress={() => setCurrent((index) => index - 1)}
                  variant="ghost"
                />
              </View>
            ) : null}
            <View style={quizViewStyles.action}>
              <Button
                // After time ran out the answers go as they are, even all blank.
                disabled={
                  sending ||
                  (canSendNow &&
                    !timeUp &&
                    answers.every((answer) => answer === null) &&
                    written.every((value) => value.trim() === ''))
                }
                icon="arrowRight"
                label={
                  canSendNow
                    ? sending
                      ? participant.quizSubmitting
                      : participant.quizSubmit
                    : text.nextQuestion
                }
                loading={sending}
                // A question can be left blank: "next" skips it and it is sent unanswered.
                onPress={() =>
                  canSendNow
                    ? void send(timeUp)
                    : setCurrent((index) => index + 1)
                }
                variant="sun"
              />
            </View>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

/** The written answer, its verdict with the points and the grader's feedback (never a dry "wrong"). */
function openReview(
  question: QuizResultQuestionDto,
  text: ReturnType<typeof useMessages>['messages']['quiz'],
  points: (value: number) => string
): string {
  const open = question.open;
  if (!open || open.text === '') return text.reviewOpenBlank;
  const written = interpolate(text.reviewOpen, { answer: open.text });
  if (open.verdict === null) return `${written}\n${text.reviewOpenPending}`;
  const verdict = {
    ALIGNED: text.openVerdictAligned,
    PARTIAL: text.openVerdictPartial,
    OFF: text.openVerdictOff,
  }[open.verdict];
  const lines = [
    written,
    interpolate(verdict, { points: points(open.pointsEarned) }),
  ];
  return (open.feedback ? [...lines, open.feedback] : lines).join('\n');
}
