import { useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { ChallengeApiError, challengeApi } from '../../../../api';
import { Button } from '../../../../components/ui';
import { googleWebClientId } from '../../../../config';
import { useParticipant } from '../../../../context';
import type { AppMessages, Locale } from '../../../../i18n';
import { requestGoogleIdToken } from '../../../../lib';
import { challengeColors } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';
import { Card } from '../Card';

interface AccountCardProps {
  locale: Locale;
  messages: AppMessages;
}

type Step = 'form' | 'code';

const TOO_MANY_REQUESTS = 429;

const accountCardStyles = StyleSheet.create({
  input: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: challengeColors.ink,
    backgroundColor: challengeColors.paper,
    color: challengeColors.ink,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  label: { color: challengeColors.ink, fontSize: 14, fontWeight: '700' },
  info: { color: challengeColors.ink, fontSize: 15, lineHeight: 22 },
  error: { color: challengeColors.ember, fontSize: 14, fontWeight: '700' },
  divider: { color: challengeColors.bark, fontSize: 14, textAlign: 'center' },
});

/** Sign up or sign in with Google or an emailed code (no password): on another device it recovers the progress. */
export function AccountCard({
  locale,
  messages,
}: AccountCardProps): React.JSX.Element {
  const { participant: text } = messages;
  const { me, refresh } = useParticipant();
  const [step, setStep] = useState<Step>('form');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function messageFor(cause: unknown, fallback: string): string {
    return cause instanceof ChallengeApiError &&
      cause.status === TOO_MANY_REQUESTS
      ? text.tooManyAttempts
      : fallback;
  }

  async function sendCode(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await challengeApi.requestEmailCode(email.trim(), name.trim(), locale);
      setStep('code');
    } catch (cause) {
      setError(messageFor(cause, text.genericError));
    } finally {
      setBusy(false);
    }
  }

  async function continueWithGoogle(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const idToken = await requestGoogleIdToken();
      if (!idToken) return;
      await challengeApi.signInWithGoogle(idToken, locale);
      // The token may now be another account's: load progress and profile again.
      await refresh();
    } catch (cause) {
      setError(messageFor(cause, text.googleError));
    } finally {
      setBusy(false);
    }
  }

  async function verify(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await challengeApi.verifyEmailCode(email.trim(), code.trim(), locale);
      // The token may now be another account's: load progress and profile again.
      await refresh();
      setStep('form');
      setCode('');
    } catch (cause) {
      setError(messageFor(cause, text.invalidCode));
    } finally {
      setBusy(false);
    }
  }

  if (me?.registered) {
    return (
      <Card title={text.accountTitle}>
        <Text style={accountCardStyles.info}>
          {interpolate(text.registeredAs, { email: me.email ?? '' })}
        </Text>
      </Card>
    );
  }

  return (
    <Card text={text.accountText} title={text.accountTitle}>
      {step === 'form' ? (
        <>
          {googleWebClientId ? (
            <>
              <Button
                disabled={busy}
                label={text.continueWithGoogle}
                onPress={() => void continueWithGoogle()}
                variant="secondary"
              />
              <Text style={accountCardStyles.divider}>{text.orUseEmail}</Text>
            </>
          ) : null}
          <Text style={accountCardStyles.label}>{text.emailLabel}</Text>
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            onChangeText={setEmail}
            style={accountCardStyles.input}
            textContentType="emailAddress"
            value={email}
          />
          <Text style={accountCardStyles.label}>{text.nameLabel}</Text>
          <TextInput
            autoComplete="name"
            maxLength={60}
            onChangeText={setName}
            style={accountCardStyles.input}
            value={name}
          />
          <Button
            disabled={!email.includes('@')}
            label={text.sendCode}
            loading={busy}
            onPress={() => void sendCode()}
          />
        </>
      ) : (
        <>
          <Text style={accountCardStyles.info}>
            {interpolate(text.codeSent, { email: email.trim() })}
          </Text>
          <Text style={accountCardStyles.label}>{text.codeLabel}</Text>
          <TextInput
            autoComplete="one-time-code"
            keyboardType="number-pad"
            maxLength={6}
            onChangeText={setCode}
            style={accountCardStyles.input}
            value={code}
          />
          <Button
            disabled={code.trim().length !== 6}
            label={text.verify}
            loading={busy}
            onPress={() => void verify()}
          />
        </>
      )}
      {error ? (
        <Text accessibilityLiveRegion="polite" style={accountCardStyles.error}>
          {error}
        </Text>
      ) : null}
    </Card>
  );
}
