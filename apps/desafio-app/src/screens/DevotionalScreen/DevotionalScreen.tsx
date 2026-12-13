import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { BackHeader, Button, Screen, StateMessage } from '../../components/ui';
import { useChallengeContent } from '../../context';
import { useDevotional, useMessages } from '../../hooks';
import { ArticleView } from './components/ArticleView';
import { QuizView } from './components/QuizView';

const FALLBACK_TIMEZONE = 'America/Montevideo';
// `?modo=cuestionario` opens the questions of an article instead of its reading.
const QUIZ_MODE = 'cuestionario';

interface DevotionalScreenProps {
  slug: string;
}

/** A day of the challenge: the reading, or its quiz (a quiz day, or an article's questions). */
export function DevotionalScreen({
  slug,
}: DevotionalScreenProps): React.JSX.Element {
  const router = useRouter();
  const { modo } = useLocalSearchParams<{ modo?: string }>();
  const { messages } = useMessages();
  const { state: content } = useChallengeContent();
  const [attempt, setAttempt] = useState(0);
  const state = useDevotional(slug, attempt);
  const timezone =
    content.status === 'ready' ? content.challenge.timezone : FALLBACK_TIMEZONE;

  if (state.status !== 'ready') {
    return (
      <Screen>
        <BackHeader title="" />
        {state.status === 'loading' ? (
          <StateMessage loading={messages.loading} />
        ) : null}
        {state.status === 'error' ? (
          <StateMessage
            message={messages.loadError}
            onRetry={() => setAttempt((count) => count + 1)}
            retryLabel={messages.retry}
          />
        ) : null}
        {state.status === 'missing' ? (
          <>
            <StateMessage
              message={`${messages.notFoundTitle}. ${messages.notFoundText}`}
            />
            <Button
              label={messages.back}
              onPress={() => router.navigate('/lecturas')}
            />
          </>
        ) : null}
      </Screen>
    );
  }

  const { devotional } = state;
  const archived =
    content.status === 'ready' &&
    (content.challenge.edition?.archived ?? false);
  const showQuiz =
    devotional.kind === 'quiz' || (modo === QUIZ_MODE && devotional.hasQuiz);
  if (showQuiz && archived) {
    return (
      <Screen>
        <BackHeader title="" />
        <StateMessage message={messages.between.ended} />
      </Screen>
    );
  }
  return showQuiz ? (
    <QuizView devotional={devotional} key={`${slug}-quiz`} />
  ) : (
    <ArticleView
      archived={archived}
      devotional={devotional}
      key={slug}
      timezone={timezone}
    />
  );
}
