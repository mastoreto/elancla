import { RemindersCard } from '../../components/RemindersCard';
import { BackHeader, Screen, StateMessage } from '../../components/ui';
import { useChallengeContent } from '../../context';
import { useMessages } from '../../hooks';

const REMINDER_FALLBACK_HOUR = 7;

/** "Notifications", from the bell: the daily reminder. */
export function NotificationsScreen(): React.JSX.Element {
  const { messages } = useMessages();
  const { state } = useChallengeContent();
  const edition = state.status === 'ready' ? state.challenge.edition : null;
  return (
    <Screen gap={20}>
      <BackHeader title={messages.nav.notifications} />
      {edition ? (
        <RemindersCard
          defaultHour={edition.reminderDefaultHour ?? REMINDER_FALLBACK_HOUR}
          messages={messages}
        />
      ) : (
        <StateMessage message={messages.participant.remindersOutside} />
      )}
    </Screen>
  );
}
