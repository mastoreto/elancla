import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { challengeApi } from '../../api';
import { useParticipant } from '../../context';
import type { AppMessages } from '../../i18n';
import { challengeColors, font } from '../../theme';
import { churchErrorMessage } from '../../utils/churchErrorMessage';
import { interpolate } from '../../utils/interpolate';
import { ChurchField } from '../ChurchField';
import { Button, Card, Chip, SectionLabel } from '../ui';
import { useMyChurch } from './hooks/useMyChurch';

interface ChurchCardProps {
  messages: AppMessages;
}

const JOIN_BASE_URL = 'https://desafio.elancla.uy/unirme';
const CODE_LENGTH = 6;
const COUNTRIES = [
  'UY',
  'AR',
  'BR',
  'CL',
  'PY',
  'BO',
  'PE',
  'CO',
  'EC',
  'VE',
  'MX',
  'ES',
  'US',
];

const churchCardStyles = StyleSheet.create({
  section: { gap: 10 },
  name: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  label: { ...font.bold, color: challengeColors.ink, fontSize: 14 },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  note: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 14,
    lineHeight: 20,
  },
  code: {
    ...font.display,
    alignSelf: 'flex-start',
    borderRadius: 16,
    backgroundColor: challengeColors.sunTint,
    color: challengeColors.ink,
    fontSize: 28,
    letterSpacing: 3,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  status: { ...font.bold, color: challengeColors.ink, fontSize: 14 },
  error: { ...font.bold, color: challengeColors.ember, fontSize: 14 },
  countries: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});

/**
 * "Tu iglesia" in the settings (plan 1.15): the church and its code to invite, joining with a code
 * (no account needed), registering a church (needs an account) and the way into "Administrar".
 */
export function ChurchCard({
  messages,
}: ChurchCardProps): React.JSX.Element | null {
  const router = useRouter();
  const { me: profile } = useParticipant();
  const { state, reload } = useMyChurch();
  const text = messages.churches;
  const [code, setCode] = useState('');
  const [found, setFound] = useState<{ name: string; city: string } | null>(
    null
  );
  const [registering, setRegistering] = useState(false);
  const [form, setForm] = useState({
    name: '',
    country: 'UY',
    city: '',
    address: '',
  });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (state.status !== 'ready') return null;
  const church = state.me?.church ?? null;
  const adminRole = state.me?.adminRole ?? null;

  async function run(action: () => Promise<string | null>): Promise<void> {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      setStatus(await action());
      await reload();
    } catch (cause) {
      setError(churchErrorMessage(cause, text));
    } finally {
      setBusy(false);
    }
  }

  const lookup = () =>
    run(async () => {
      const typed = code.trim().toUpperCase();
      if (typed.length !== CODE_LENGTH) throw new Error('invalid');
      const preview = await challengeApi.previewChurch(typed);
      setFound(preview ? { name: preview.name, city: preview.city } : null);
      return null;
    });

  const join = () =>
    run(async () => {
      const joined = await challengeApi.joinChurch(code.trim().toUpperCase());
      setFound(null);
      setCode('');
      return interpolate(text.joined, { name: joined?.church?.name ?? '' });
    });

  const register = () =>
    run(async () => {
      await challengeApi.createChurch({
        name: form.name.trim(),
        country: form.country,
        city: form.city.trim(),
        address: form.address.trim(),
      });
      setRegistering(false);
      return text.registered;
    });

  const leave = () =>
    run(async () => {
      await challengeApi.leaveChurch();
      return text.left;
    });

  async function share(): Promise<void> {
    if (!church) return;
    await Share.share({
      message: interpolate(text.shareText, {
        name: church.name,
        code: church.code,
        url: `${JOIN_BASE_URL}/${church.code}`,
      }),
    }).catch(() => undefined);
  }

  return (
    <View style={churchCardStyles.section}>
      <SectionLabel>{text.title}</SectionLabel>
      <Card>
        {church ? (
          <>
            <Text style={churchCardStyles.name}>
              {interpolate(text.yourChurch, {
                name: church.name,
                city: church.city,
              })}
            </Text>
            <Text style={churchCardStyles.label}>{text.yourCode}</Text>
            <Text selectable style={churchCardStyles.code}>
              {church.code}
            </Text>
            <Button
              label={text.share}
              onPress={() => void share()}
              variant="outline"
            />
            {adminRole ? (
              <Button
                icon="chevronRight"
                label={text.admin}
                onPress={() => router.push('/administrar')}
                variant="outline"
              />
            ) : null}
            <Button
              disabled={busy}
              label={text.leave}
              onPress={() => void leave()}
              variant="ghost"
            />
          </>
        ) : (
          <>
            <Text style={churchCardStyles.title}>{text.noChurchTitle}</Text>
            <Text style={churchCardStyles.note}>{text.noChurchText}</Text>
            <ChurchField
              autoCapitalize="characters"
              label={text.codeLabel}
              maxLength={CODE_LENGTH}
              onChangeText={(value) => {
                setCode(value);
                setFound(null);
              }}
              value={code}
            />
            <Button
              disabled={busy || code.trim().length !== CODE_LENGTH}
              label={text.preview}
              onPress={() => void lookup()}
              variant="primary"
            />
            {found ? (
              <Button
                disabled={busy}
                label={interpolate(text.join, { name: found.name })}
                onPress={() => void join()}
                variant="sun"
              />
            ) : null}
            <Button
              label={text.registerTitle}
              onPress={() => setRegistering((current) => !current)}
              variant="ghost"
            />
            {registering ? (
              <>
                <Text style={churchCardStyles.note}>{text.registerText}</Text>
                {profile?.registered ? null : (
                  <Text style={churchCardStyles.error}>
                    {text.registerNeedsAccount}
                  </Text>
                )}
                <ChurchField
                  label={text.nameLabel}
                  maxLength={80}
                  onChangeText={(value) => setForm({ ...form, name: value })}
                  value={form.name}
                />
                <Text style={churchCardStyles.label}>{text.countryLabel}</Text>
                <View style={churchCardStyles.countries}>
                  {COUNTRIES.map((country) => (
                    <Chip
                      key={country}
                      label={country}
                      onPress={() => setForm({ ...form, country })}
                      selected={form.country === country}
                    />
                  ))}
                </View>
                <ChurchField
                  label={text.cityLabel}
                  maxLength={60}
                  onChangeText={(value) => setForm({ ...form, city: value })}
                  value={form.city}
                />
                <ChurchField
                  label={text.addressLabel}
                  maxLength={120}
                  onChangeText={(value) => setForm({ ...form, address: value })}
                  value={form.address}
                />
                <Button
                  disabled={
                    busy ||
                    !form.name.trim() ||
                    !form.city.trim() ||
                    !form.address.trim()
                  }
                  label={text.register}
                  onPress={() => void register()}
                  variant="primary"
                />
              </>
            ) : null}
          </>
        )}
        {status ? <Text style={churchCardStyles.status}>{status}</Text> : null}
        {error ? <Text style={churchCardStyles.error}>{error}</Text> : null}
      </Card>
    </View>
  );
}
