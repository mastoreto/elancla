import { Screen, SectionTitle, StateMessage } from '../../components/ui';
import { useChallengeContent } from '../../context';
import { useMessages } from '../../hooks';
import { challengeDays } from '../../utils/challengeDays';
import { AccountCard } from './components/AccountCard';
import { DeleteDataCard } from './components/DeleteDataCard';
import { ProgressSummary } from './components/ProgressSummary';
import { RankingCard } from './components/RankingCard';
import { RemindersCard } from './components/RemindersCard';

const REMINDER_FALLBACK_HOUR = 7;
const DAYS_PER_WEEK = 7;

/** "My challenge": progress, points and ranking, account, reminders and data deletion. */
export function MyChallengeScreen(): React.JSX.Element {
  const { locale, messages } = useMessages();
  const { state, reload } = useChallengeContent();
  const { participant: text } = messages;

  if (state.status !== 'ready') {
    return (
      <Screen>
        <SectionTitle>{text.title}</SectionTitle>
        <StateMessage
          loading={state.status === 'loading' ? messages.loading : undefined}
          message={state.status === 'error' ? messages.loadError : undefined}
          onRetry={state.status === 'error' ? reload : undefined}
          retryLabel={messages.retry}
        />
      </Screen>
    );
  }

  const { edition, devotionals } = state.challenge;
  const days = challengeDays(devotionals);
  const totalWeeks = Math.ceil(days.totalDays / DAYS_PER_WEEK);
  const currentWeek =
    days.latestAvailableDay > 0
      ? Math.ceil(days.latestAvailableDay / DAYS_PER_WEEK)
      : null;
  return (
    <Screen>
      <SectionTitle>{text.title}</SectionTitle>
      <ProgressSummary
        badge={edition?.badge ?? null}
        days={days}
        messages={messages}
      />
      <RankingCard
        currentWeek={currentWeek}
        editionEnded={
          days.totalDays > 0 && days.latestAvailableDay >= days.totalDays
        }
        messages={messages}
        totalWeeks={totalWeeks}
      />
      <AccountCard locale={locale} messages={messages} />
      <RemindersCard
        defaultHour={edition?.reminderDefaultHour ?? REMINDER_FALLBACK_HOUR}
        messages={messages}
      />
      <DeleteDataCard messages={messages} />
    </Screen>
  );
}
