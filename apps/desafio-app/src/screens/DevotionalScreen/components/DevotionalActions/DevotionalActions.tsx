import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../../../../components/ui';
import { useParticipant } from '../../../../context';
import { useMessages } from '../../../../hooks';
import type { AppMessages } from '../../../../i18n';
import { challengeColors } from '../../../../theme';
import { DevotionalQuiz } from '../DevotionalQuiz';

interface DevotionalActionsProps {
  day: number;
  kind: 'article' | 'quiz';
  /** The quiz is graded on the server: the screen only knows there is one. */
  hasQuiz: boolean;
  messages: AppMessages;
  /** The passage has not been read yet (D-66): "mark as read" waits, with a hint. */
  readBlocked?: boolean;
}

const devotionalActionsStyles = StyleSheet.create({
  container: { gap: 20 },
  read: { color: challengeColors.bark, fontSize: 16, fontWeight: '800' },
  error: { color: challengeColors.ember, fontSize: 15, fontWeight: '700' },
  hint: { color: challengeColors.bark, fontSize: 14, fontWeight: '700' },
});

/**
 * Marks the day as read and hosts its quiz. The quiz is graded on the server (plan 1.14) and
 * marking its day read is part of sending it, so a quiz day has no button of its own.
 */
export function DevotionalActions({
  day,
  kind,
  hasQuiz,
  messages,
  readBlocked = false,
}: DevotionalActionsProps): React.JSX.Element {
  const { participant: text } = messages;
  const { locale } = useMessages();
  const { progress, markRead } = useParticipant();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [marked, setMarked] = useState(false);

  const isRead =
    marked || (progress?.entries.some((item) => item.day === day) ?? false);
  // Another day's screen reuses this component: forget what was marked here.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `day` is the reset trigger
  useEffect(() => setMarked(false), [day]);

  async function save(): Promise<void> {
    setSaving(true);
    setFailed(false);
    try {
      await markRead(day);
      setMarked(true);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  const showButton = !isRead && kind === 'article';

  return (
    <View style={devotionalActionsStyles.container}>
      {hasQuiz ? (
        <DevotionalQuiz day={day} locale={locale} messages={messages} />
      ) : null}
      {isRead ? (
        <Text style={devotionalActionsStyles.read}>✓ {text.read}</Text>
      ) : null}
      {failed ? (
        <Text style={devotionalActionsStyles.error}>{text.saveError}</Text>
      ) : null}
      {showButton ? (
        <Button
          label={saving ? text.marking : text.markRead}
          disabled={readBlocked}
          loading={saving}
          onPress={() => void save()}
        />
      ) : null}
      {showButton && readBlocked ? (
        <Text style={devotionalActionsStyles.hint}>
          {messages.passage.hint}
        </Text>
      ) : null}
    </View>
  );
}
