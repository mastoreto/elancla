import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { challengeApi } from '../../api';
import {
  BackHeader,
  Button,
  Card,
  Screen,
  StateMessage,
} from '../../components/ui';
import { useParticipant } from '../../context';
import { useMessages } from '../../hooks';
import { challengeColors, font } from '../../theme';
import { churchErrorMessage } from '../../utils/churchErrorMessage';
import { interpolate } from '../../utils/interpolate';

const joinChurchScreenStyles = StyleSheet.create({
  name: {
    ...font.extrabold,
    color: challengeColors.ink,
    fontSize: 20,
    textAlign: 'center',
  },
  text: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  status: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 15,
    textAlign: 'center',
  },
  error: {
    ...font.bold,
    color: challengeColors.ember,
    fontSize: 15,
    textAlign: 'center',
  },
});

type Church = { name: string; city: string };

/** `desafio://unirme/{code}`: the church behind an invitation, and a tap to join it. */
export function JoinChurchScreen(): React.JSX.Element {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { messages } = useMessages();
  const { refresh } = useParticipant();
  const text = messages.churches;
  const typed = (code ?? '').toUpperCase();
  const [church, setChurch] = useState<Church | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    challengeApi
      .previewChurch(typed)
      .then((preview) => {
        if (!cancelled) setChurch(preview);
      })
      .catch((cause) => {
        if (!cancelled) setError(churchErrorMessage(cause, text));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [typed, text]);

  async function join(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const joined = await challengeApi.joinChurch(typed);
      setStatus(interpolate(text.joined, { name: joined?.church?.name ?? '' }));
      setChurch(null);
      await refresh();
    } catch (cause) {
      setError(churchErrorMessage(cause, text));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen gap={20}>
      <BackHeader title={text.seoTitle} />
      {loading ? <StateMessage loading={messages.loading} /> : null}
      <Card>
        <Text style={joinChurchScreenStyles.text}>{text.joinPageText}</Text>
        {church ? (
          <>
            <Text style={joinChurchScreenStyles.name}>
              {interpolate(text.yourChurch, {
                name: church.name,
                city: church.city,
              })}
            </Text>
            <Button
              disabled={busy}
              label={interpolate(text.join, { name: church.name })}
              onPress={() => void join()}
              variant="sun"
            />
          </>
        ) : null}
        {status ? (
          <Text style={joinChurchScreenStyles.status}>{status}</Text>
        ) : null}
        {error ? (
          <Text style={joinChurchScreenStyles.error}>{error}</Text>
        ) : null}
      </Card>
    </Screen>
  );
}
