import { StyleSheet, View } from 'react-native';
import { Screen, StateMessage } from '../../components/ui';
import { useChallengeContent, useParticipant } from '../../context';
import { useMessages } from '../../hooks';
import { challengeDays } from '../../utils/challengeDays';
import { ComingSoon } from './components/ComingSoon';
import { DevotionalListItem } from './components/DevotionalListItem';
import { EditionHero } from './components/EditionHero';
import { ProgressTeaser } from './components/ProgressTeaser';

const CHURCH_URL_FALLBACK = 'https://elancla.uy';

const homeScreenStyles = StyleSheet.create({
  list: { gap: 28 },
});

/** Home: the edition, its readings and the list of days. */
export function HomeScreen(): React.JSX.Element {
  const { locale, messages } = useMessages();
  const { state, reload } = useChallengeContent();
  const { progress } = useParticipant();

  if (state.status !== 'ready') {
    return (
      <Screen>
        <StateMessage
          loading={state.status === 'loading' ? messages.loading : undefined}
          message={state.status === 'error' ? messages.loadError : undefined}
          onRetry={state.status === 'error' ? reload : undefined}
          retryLabel={messages.retry}
        />
      </Screen>
    );
  }

  const { challenge } = state;
  const { edition, devotionals } = challenge;
  if (!edition) {
    return (
      <Screen>
        <ComingSoon
          churchUrl={challenge.church.url || CHURCH_URL_FALLBACK}
          messages={{ ...messages, photoAlt: messages.photoAlt }}
        />
      </Screen>
    );
  }

  const readDays = new Set(progress?.entries.map((entry) => entry.day));
  return (
    <Screen>
      <EditionHero edition={edition} locale={locale} messages={messages} />
      <ProgressTeaser days={challengeDays(devotionals)} />
      <View
        accessibilityLabel={messages.devotionals}
        style={homeScreenStyles.list}
      >
        {devotionals.map((devotional) => (
          <DevotionalListItem
            key={devotional.day}
            devotional={devotional}
            isRead={readDays.has(devotional.day)}
            locale={locale}
            messages={messages}
            timezone={challenge.timezone}
          />
        ))}
      </View>
    </Screen>
  );
}
