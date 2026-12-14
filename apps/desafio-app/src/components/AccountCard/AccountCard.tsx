import { type PropsWithChildren, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { ChallengeApiError, challengeApi } from '../../api';
import { googleWebClientId } from '../../config';
import { useParticipant } from '../../context';
import type { AppMessages, Locale } from '../../i18n';
import { GoogleSignInError, requestGoogleIdToken } from '../../lib';
import { challengeColors, font } from '../../theme';
import { interpolate } from '../../utils/interpolate';
import { GoogleMark } from '../GoogleMark';
import { Button, Card } from '../ui';

interface AccountCardProps extends PropsWithChildren {
  locale: Locale;
  messages: AppMessages;
}

// `choose` shows Google and "sign up with email"; the email form opens only when picked.
type Step = 'choose' | 'form' | 'code';

const TOO_MANY_REQUESTS = 429;
const SERVICE_UNAVAILABLE = 503;

const AVATAR = 52;

const accountCardStyles = StyleSheet.create({
  input: {
    ...font.semibold,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(31,42,48,0.16)',
    backgroundColor: challengeColors.paper,
    color: challengeColors.ink,
    fontSize: 15,
    paddingHorizontal: 14,
  },
  label: { ...font.bold, color: challengeColors.ink, fontSize: 14 },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  info: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 14,
    lineHeight: 20,
  },
  error: { ...font.bold, color: challengeColors.ember, fontSize: 14 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: AVATAR / 2,
    backgroundColor: challengeColors.sky,
  },
  initial: { ...font.extrabold, color: challengeColors.ink, fontSize: 20 },
  personText: { flex: 1, minWidth: 0, gap: 2 },
  name: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  email: { ...font.semibold, color: challengeColors.bark, fontSize: 13 },
  rule: { height: 1, backgroundColor: challengeColors.line },
});

/** Sign up or sign in with Google or an emailed code (no password): on another device it recovers the progress. */
export function AccountCard({
  locale,
  messages,
  children,
}: AccountCardProps): React.JSX.Element {
  const { participant: text } = messages;
  const { me, refresh } = useParticipant();
  const [step, setStep] = useState<Step>(googleWebClientId ? 'choose' : 'form');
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

  /** Says what failed: Google refusing the build, the network, the server, or an unknown code. */
  function googleMessageFor(cause: unknown): string {
    if (cause instanceof GoogleSignInError) {
      const code = cause.code ?? '—';
      if (cause.failure === 'config')
        return interpolate(text.googleConfigError, { code });
      if (cause.failure === 'network') return text.googleNetworkError;
      return interpolate(text.googleErrorCode, { code });
    }
    if (
      cause instanceof ChallengeApiError &&
      cause.status === SERVICE_UNAVAILABLE
    )
      return text.googleUnavailable;
    return messageFor(cause, text.googleError);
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
      setError(googleMessageFor(cause));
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
    const name = me.displayName || me.email || '';
    return (
      <Card>
        <View style={accountCardStyles.person}>
          <View style={accountCardStyles.avatar}>
            <Text style={accountCardStyles.initial}>
              {name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={accountCardStyles.personText}>
            <Text numberOfLines={1} style={accountCardStyles.name}>
              {me.displayName || text.accountTitle}
            </Text>
            <Text numberOfLines={1} style={accountCardStyles.email}>
              {interpolate(text.registeredAs, {
                email: me.email ?? '',
              }).replace(/\.$/, '')}
            </Text>
          </View>
        </View>
        <View style={accountCardStyles.rule} />
        {children}
      </Card>
    );
  }

  return (
    <Card>
      <Text style={accountCardStyles.title}>{text.accountTitle}</Text>
      <Text style={accountCardStyles.info}>{text.accountText}</Text>
      {step === 'choose' ? (
        <>
          <Button
            disabled={busy}
            label={text.continueWithGoogle}
            leading={<GoogleMark />}
            onPress={() => void continueWithGoogle()}
            variant="outline"
          />
          <Button
            icon="arrowRight"
            label={text.signUpWithEmail}
            onPress={() => setStep('form')}
          />
        </>
      ) : null}
      {step === 'form' ? (
        <>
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
      ) : null}
      {step === 'code' ? (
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
      ) : null}
      {error ? (
        <Text accessibilityLiveRegion="polite" style={accountCardStyles.error}>
          {error}
        </Text>
      ) : null}
      {children ? (
        <>
          <View style={accountCardStyles.rule} />
          {children}
        </>
      ) : null}
    </Card>
  );
}
