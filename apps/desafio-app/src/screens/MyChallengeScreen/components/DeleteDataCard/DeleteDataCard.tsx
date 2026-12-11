import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { challengeApi } from '../../../../api';
import { Button } from '../../../../components/ui';
import { useParticipant, useReminders } from '../../../../context';
import type { AppMessages } from '../../../../i18n';
import { challengeColors } from '../../../../theme';
import { Card } from '../Card';

interface DeleteDataCardProps {
  messages: AppMessages;
}

const deleteDataCardStyles = StyleSheet.create({
  status: { color: challengeColors.bark, fontSize: 14, fontWeight: '700' },
  link: { alignSelf: 'flex-start' },
});

/** Erases the participant with everything they did (Ley 18.331), from their own phone. */
export function DeleteDataCard({
  messages,
}: DeleteDataCardProps): React.JSX.Element {
  const { participant: text } = messages;
  const router = useRouter();
  const { reset } = useParticipant();
  const { prefs, update } = useReminders();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function erase(): Promise<void> {
    setBusy(true);
    try {
      await challengeApi.deleteMe();
      reset();
      // No more progress to remind about: turn the local reminders off too.
      if (prefs?.enabled) await update({ ...prefs, enabled: false });
      setStatus(text.deleted);
    } catch {
      setStatus(text.deleteFailed);
    } finally {
      setBusy(false);
    }
  }

  function confirm(): void {
    Alert.alert(text.deleteTitle, text.deleteConfirm, [
      { text: messages.cancel, style: 'cancel' },
      {
        text: text.deleteButton,
        style: 'destructive',
        onPress: () => void erase(),
      },
    ]);
  }

  return (
    <Card text={text.deleteText} title={text.deleteTitle}>
      <Button
        label={text.deleteButton}
        loading={busy}
        onPress={confirm}
        variant="danger"
      />
      {status ? (
        <Text
          accessibilityLiveRegion="polite"
          style={deleteDataCardStyles.status}
        >
          {status}
        </Text>
      ) : null}
      <Button
        label={text.deleteAccountLink}
        onPress={() => router.push('/eliminar-cuenta')}
        variant="secondary"
      />
    </Card>
  );
}
