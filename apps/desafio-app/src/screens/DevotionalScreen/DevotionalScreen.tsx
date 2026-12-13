import type { PublicDevotionalDto } from '@ancla/contracts';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { challengeApi } from '../../api';
import { Button, Screen, StateMessage } from '../../components/ui';
import { youversionConfig } from '../../config';
import { useChallengeContent } from '../../context';
import { useMessages } from '../../hooks';
import { DevotionalActions } from './components/DevotionalActions';
import { DevotionalHeader } from './components/DevotionalHeader';
import { DevotionalNavigator } from './components/DevotionalNavigator';
import { LinkedDevotional } from './components/LinkedDevotional';
import {
  PassageReader,
  type PassageReadingState,
} from './components/PassageReader';
import { RichBody } from './components/RichBody';

const FALLBACK_TIMEZONE = 'America/Montevideo';

type DevotionalState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'missing' }
  | { status: 'ready'; devotional: PublicDevotionalDto };

interface DevotionalScreenProps {
  slug: string;
  /** Receives the day's title once loaded, for the native header. */
  onTitle?: (title: string) => void;
}

const devotionalScreenStyles = StyleSheet.create({
  content: { gap: 24 },
});

/** A day of the challenge: the reading (or quiz), marking it read and moving between days. */
export function DevotionalScreen({
  slug,
  onTitle,
}: DevotionalScreenProps): React.JSX.Element {
  const router = useRouter();
  const { locale, messages } = useMessages();
  const { state: content } = useChallengeContent();
  const [state, setState] = useState<DevotionalState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [passageState, setPassageState] =
    useState<PassageReadingState>('unavailable');
  const timezone =
    content.status === 'ready' ? content.challenge.timezone : FALLBACK_TIMEZONE;

  // `attempt` re-runs the load on retry.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    challengeApi
      .loadDevotional(slug, locale)
      .then((devotional) => {
        if (cancelled) return;
        if (!devotional) return setState({ status: 'missing' });
        onTitle?.(devotional.title);
        setPassageState(
          youversionConfig && devotional.kind === 'article'
            ? 'loading'
            : 'unavailable'
        );
        setState({ status: 'ready', devotional });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [slug, locale, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  if (state.status === 'loading')
    return (
      <Screen clearStatusBar={false}>
        <StateMessage loading={messages.loading} />
      </Screen>
    );
  if (state.status === 'error')
    return (
      <Screen clearStatusBar={false}>
        <StateMessage
          message={messages.loadError}
          onRetry={retry}
          retryLabel={messages.retry}
        />
      </Screen>
    );
  if (state.status === 'missing')
    return (
      <Screen clearStatusBar={false}>
        <StateMessage
          message={`${messages.notFoundTitle}. ${messages.notFoundText}`}
        />
        <Button label={messages.back} onPress={() => router.navigate('/')} />
      </Screen>
    );

  const { devotional } = state;
  return (
    <Screen clearStatusBar={false}>
      <View style={devotionalScreenStyles.content}>
        <DevotionalHeader
          devotional={devotional}
          locale={locale}
          messages={messages}
          timezone={timezone}
        />
        {youversionConfig && devotional.kind === 'article' ? (
          <PassageReader
            config={youversionConfig}
            key={devotional.slug}
            messages={messages}
            onStateChange={setPassageState}
            passage={devotional.passage}
          />
        ) : null}
        {devotional.body ? (
          <RichBody
            doc={devotional.body}
            watchVideoLabel={messages.watchVideo}
          />
        ) : null}
        {devotional.linkedDevotional ? (
          <LinkedDevotional
            linked={devotional.linkedDevotional}
            messages={messages}
          />
        ) : null}
        <DevotionalActions
          day={devotional.day}
          key={devotional.slug}
          kind={devotional.kind}
          messages={messages}
          hasQuiz={devotional.hasQuiz}
          readBlocked={passageState === 'loading' || passageState === 'reading'}
        />
        <DevotionalNavigator
          messages={messages}
          next={devotional.next}
          previous={devotional.previous}
        />
      </View>
    </Screen>
  );
}
