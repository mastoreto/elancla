import { useState } from 'react';
import {
  PageHeader,
  Screen,
  Segmented,
  StateMessage,
} from '../../components/ui';
import { useChallengeContent, useParticipant } from '../../context';
import { useMessages } from '../../hooks';
import { editionAchievements } from '../../utils/editionAchievements';
import { editionProgress } from '../../utils/editionProgress';
import { interpolate } from '../../utils/interpolate';
import { AchievementsView } from './components/AchievementsView';
import { StatsView } from './components/StatsView';

type ProgressView = 'stats' | 'achievements';

/** "Progress": the participant's stats (Estadísticas) and achievements (Logros), one at a time. */
export function ProgressScreen(): React.JSX.Element {
  const { locale, messages } = useMessages();
  const { state, reload } = useChallengeContent();
  const { progress } = useParticipant();
  const [view, setView] = useState<ProgressView>('stats');
  const text = messages.progress;
  const tabs = (
    <Segmented
      onChange={setView}
      options={[
        { value: 'stats', label: text.stats },
        { value: 'achievements', label: text.achievements },
      ]}
      value={view}
    />
  );

  if (state.status !== 'ready' || !state.challenge.edition) {
    return (
      <Screen gap={14} tabs>
        <PageHeader title={text.statsTitle} />
        <StateMessage
          loading={state.status === 'loading' ? messages.loading : undefined}
          message={
            state.status === 'error'
              ? messages.loadError
              : messages.progressSoon
          }
          onRetry={state.status === 'error' ? reload : undefined}
          retryLabel={messages.retry}
        />
      </Screen>
    );
  }

  const { devotionals, edition } = state.challenge;
  const standing = editionProgress(devotionals, progress);
  const listed = editionAchievements(standing.days.totalDays, {
    constancy: standing.dailyRelease,
  });
  const total = listed.length;
  const earned = listed.filter((id) =>
    standing.summary.achievements.includes(id)
  ).length;
  return (
    <Screen gap={14} tabs>
      {view === 'stats' ? (
        <PageHeader title={text.statsTitle} />
      ) : (
        <PageHeader
          subtitle={interpolate(text.achievementsCount, {
            earned,
            total,
          })}
          title={text.achievementsTitle}
        />
      )}
      {tabs}
      {view === 'stats' ? (
        <StatsView
          devotionals={devotionals}
          locale={locale}
          messages={messages}
          standing={standing}
        />
      ) : (
        <AchievementsView
          badge={edition.badge}
          messages={messages}
          standing={standing}
        />
      )}
    </Screen>
  );
}
