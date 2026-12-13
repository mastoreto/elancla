import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { challengeApi } from '../../../../api';
import { Button, Card } from '../../../../components/ui';
import { useParticipant, useReminders } from '../../../../context';
import type { AppMessages } from '../../../../i18n';
import { challengeColors, font } from '../../../../theme';

interface DeleteDataCardProps {
  messages: AppMessages;
}

const deleteDataCardStyles = StyleSheet.create({
  text: {
    ...font.regular,
    color: challengeColors.ink,
    fontSize: 14,
    lineHeight: 21,
  },
  status: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 14,
    textAlign: 'center',
  },
  link: { alignSelf: 'center', paddingVertical: 4 },
  linkText: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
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
    <Card background={challengeColors.emberTint} gap={12}>
      <Text style={deleteDataCardStyles.text}>{text.deleteText}</Text>
      <Button
        icon="trash"
        iconPosition="start"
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
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/eliminar-cuenta')}
        style={deleteDataCardStyles.link}
      >
        <Text style={deleteDataCardStyles.linkText}>
          {text.deleteAccountLink}
        </Text>
      </Pressable>
    </Card>
  );
}
