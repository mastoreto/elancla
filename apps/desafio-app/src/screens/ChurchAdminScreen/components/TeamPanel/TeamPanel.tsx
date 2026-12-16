import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChallengeApiError, challengeApi } from '../../../../api';
import { ChurchField } from '../../../../components/ChurchField';
import { Button, Card, Chip, StateMessage } from '../../../../components/ui';
import { challengeColors, font } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';
import { useAdminPanel } from '../../hooks/useAdminPanel';
import type { PanelProps } from '../../types';

const NOT_FOUND = 404;
const BAD_REQUEST = 400;

const teamPanelStyles = StyleSheet.create({
  list: { gap: 8 },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  meta: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 13,
    lineHeight: 19,
  },
  label: { ...font.bold, color: challengeColors.ink, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  empty: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 15,
    textAlign: 'center',
  },
});

/** The administrators the caller can manage, and a form to add one by the email of a member. */
export function TeamPanel({
  messages,
  admin,
  notify,
}: PanelProps): React.JSX.Element {
  const text = messages.churchAdmin;
  const { state, reload } = useAdminPanel(() => challengeApi.loadAdmins(), []);
  const [email, setEmail] = useState('');
  // `''` = the whole Challenge (Challenge Admins only); otherwise one church.
  const [target, setTarget] = useState(
    admin.role === 'challenge' ? '' : (admin.churches[0]?.id ?? '')
  );
  const [busy, setBusy] = useState(false);

  async function add(): Promise<void> {
    setBusy(true);
    try {
      await challengeApi.addAdmin({
        email: email.trim(),
        ...(target ? { churchId: target } : {}),
      });
      setEmail('');
      notify(text.added);
      reload();
    } catch (cause) {
      const status = cause instanceof ChallengeApiError ? cause.status : 0;
      notify(
        status === NOT_FOUND
          ? text.addNotFound
          : status === BAD_REQUEST
            ? text.addNotMember
            : messages.churches.genericError,
        true
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(participantId: string): Promise<void> {
    setBusy(true);
    try {
      await challengeApi.removeAdmin(participantId);
      notify(text.removed);
      reload();
    } catch {
      notify(messages.churches.genericError, true);
    } finally {
      setBusy(false);
    }
  }

  if (state.status === 'loading')
    return <StateMessage loading={messages.loading} />;
  if (state.status === 'error')
    return <Text style={teamPanelStyles.empty}>{text.loadError}</Text>;
  const items = state.data?.items ?? [];
  return (
    <View style={teamPanelStyles.list}>
      {items.length === 0 ? (
        <Text style={teamPanelStyles.empty}>{text.teamEmpty}</Text>
      ) : null}
      {items.map((item) => (
        <Card gap={6} key={item.participantId} padding={14}>
          <Text style={teamPanelStyles.title}>{item.name}</Text>
          <Text style={teamPanelStyles.meta}>
            {item.role === 'challenge'
              ? text.teamRole.challenge
              : interpolate(text.teamRole.church, {
                  church: item.churchName ?? '',
                })}
          </Text>
          <Button
            disabled={busy}
            label={text.remove}
            onPress={() => void remove(item.participantId)}
            variant="outline"
          />
        </Card>
      ))}
      <Card>
        <ChurchField
          autoCapitalize="none"
          keyboardType="email-address"
          label={text.addAdminLabel}
          onChangeText={setEmail}
          value={email}
        />
        <Text style={teamPanelStyles.meta}>{text.addAdminHelp}</Text>
        {admin.role === 'challenge' ? (
          <>
            <Text style={teamPanelStyles.label}>{text.addAdminChurch}</Text>
            <View style={teamPanelStyles.chips}>
              <Chip
                label={text.addAdminAll}
                onPress={() => setTarget('')}
                selected={target === ''}
              />
              {admin.churches.map((church) => (
                <Chip
                  key={church.id}
                  label={church.name}
                  onPress={() => setTarget(church.id)}
                  selected={target === church.id}
                />
              ))}
            </View>
          </>
        ) : null}
        <Button
          disabled={busy || !email.trim()}
          label={text.add}
          onPress={() => void add()}
          variant="primary"
        />
      </Card>
    </View>
  );
}
