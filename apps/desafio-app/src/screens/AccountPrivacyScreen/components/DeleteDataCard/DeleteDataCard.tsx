import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput } from 'react-native';
import { Button, Card } from '../../../../components/ui';
import type { AppMessages } from '../../../../i18n';
import { challengeColors, font, radii } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';
import { isDeleteConfirmation } from '../../../../utils/isDeleteConfirmation';
import { useDeleteData } from '../../hooks/useDeleteData';

interface DeleteDataCardProps {
  messages: AppMessages;
}

type DeleteStep = 'start' | 'warning' | 'confirm';

const deleteDataCardStyles = StyleSheet.create({
  text: {
    ...font.regular,
    color: challengeColors.ink,
    fontSize: 14,
    lineHeight: 21,
  },
  warningTitle: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  label: { ...font.bold, color: challengeColors.ink, fontSize: 13 },
  input: {
    ...font.regular,
    height: 48,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: challengeColors.ink,
    backgroundColor: challengeColors.paper,
    color: challengeColors.ink,
    fontSize: 15,
    paddingHorizontal: 16,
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

/**
 * Erases the participant with everything they did, in two deliberate steps:
 * read what is lost, then type the confirmation word.
 */
export function DeleteDataCard({
  messages,
}: DeleteDataCardProps): React.JSX.Element {
  const { participant: text, accountPrivacy: privacy } = messages;
  const router = useRouter();
  const { busy, outcome, erase } = useDeleteData();
  const [step, setStep] = useState<DeleteStep>('start');
  const [typed, setTyped] = useState('');

  function goTo(next: DeleteStep): void {
    setTyped('');
    setStep(next);
  }

  async function confirmErase(): Promise<void> {
    await erase();
    goTo('start');
  }

  const status =
    outcome === 'deleted'
      ? text.deleted
      : outcome === 'failed'
        ? text.deleteFailed
        : null;

  return (
    <Card background={challengeColors.emberTint} gap={12}>
      {step === 'start' ? (
        <>
          <Text style={deleteDataCardStyles.text}>{text.deleteText}</Text>
          <Button
            icon="trash"
            iconPosition="start"
            label={text.deleteButton}
            onPress={() => goTo('warning')}
            variant="danger"
          />
        </>
      ) : null}
      {step === 'warning' ? (
        <>
          <Text
            accessibilityRole="alert"
            style={deleteDataCardStyles.warningTitle}
          >
            {privacy.warningTitle}
          </Text>
          <Text style={deleteDataCardStyles.text}>{privacy.warningText}</Text>
          <Button
            label={privacy.continueButton}
            onPress={() => goTo('confirm')}
            variant="danger"
          />
          <Button
            label={messages.cancel}
            onPress={() => goTo('start')}
            variant="ghost"
          />
        </>
      ) : null}
      {step === 'confirm' ? (
        <>
          <Text style={deleteDataCardStyles.label}>
            {interpolate(privacy.confirmLabel, { word: privacy.confirmWord })}
          </Text>
          <TextInput
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            onChangeText={setTyped}
            style={deleteDataCardStyles.input}
            value={typed}
          />
          <Button
            disabled={!isDeleteConfirmation(typed, privacy.confirmWord)}
            icon="trash"
            iconPosition="start"
            label={text.deleteButton}
            loading={busy}
            onPress={() => void confirmErase()}
            variant="danger"
          />
          <Button
            label={messages.cancel}
            onPress={() => goTo('start')}
            variant="ghost"
          />
        </>
      ) : null}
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
