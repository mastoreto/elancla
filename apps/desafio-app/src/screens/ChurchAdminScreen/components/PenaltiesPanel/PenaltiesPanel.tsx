import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { challengeApi } from '../../../../api';
import { Button, Card, StateMessage } from '../../../../components/ui';
import { challengeColors, font } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';
import { useAdminPanel } from '../../hooks/useAdminPanel';
import type { PanelProps } from '../../types';

const penaltiesPanelStyles = StyleSheet.create({
  list: { gap: 8 },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  meta: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 13,
    lineHeight: 19,
  },
  badge: { ...font.extrabold, color: challengeColors.ember, fontSize: 13 },
  empty: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 15,
    textAlign: 'center',
  },
});

/** Quizzes with leaves or a flag: who, which day and why, with a way to forgive the leaves. */
export function PenaltiesPanel({
  messages,
  locale,
  churchId,
  notify,
}: PanelProps): React.JSX.Element {
  const text = messages.churchAdmin;
  const [busyId, setBusyId] = useState<string | null>(null);
  const { state, reload } = useAdminPanel(
    () => challengeApi.loadAdminPenalties(churchId),
    [churchId]
  );

  async function forgive(attemptId: string): Promise<void> {
    setBusyId(attemptId);
    try {
      await challengeApi.forgivePenalty(attemptId);
      notify(text.forgiveDone);
      reload();
    } catch {
      notify(messages.churches.genericError, true);
    } finally {
      setBusyId(null);
    }
  }

  if (state.status === 'loading')
    return <StateMessage loading={messages.loading} />;
  if (state.status === 'error')
    return <Text style={penaltiesPanelStyles.empty}>{text.loadError}</Text>;
  const items = state.data?.items ?? [];
  if (items.length === 0)
    return (
      <Text style={penaltiesPanelStyles.empty}>{text.penaltiesEmpty}</Text>
    );
  return (
    <View style={penaltiesPanelStyles.list}>
      {items.map((item) => (
        <Card gap={6} key={item.attemptId} padding={14}>
          <Text style={penaltiesPanelStyles.title}>
            {`${item.name}${item.churchName ? ` · ${item.churchName}` : ''}`}
          </Text>
          <Text style={penaltiesPanelStyles.meta}>
            {interpolate(text.penaltyLine, {
              day: item.day ?? '—',
              leaves: item.leaves,
              points: formatPoints(item.penaltyPoints, locale),
            })}
          </Text>
          {item.flagReason ? (
            <Text style={penaltiesPanelStyles.meta}>
              {interpolate(text.penaltyFlag, {
                reason:
                  (text.flagReasons as Record<string, string>)[
                    item.flagReason
                  ] ?? item.flagReason,
              })}
            </Text>
          ) : null}
          {item.forgiven ? (
            <Text style={penaltiesPanelStyles.badge}>{text.forgiven}</Text>
          ) : item.leaves > 0 ? (
            <Button
              disabled={busyId === item.attemptId}
              label={text.forgive}
              onPress={() => void forgive(item.attemptId)}
              variant="outline"
            />
          ) : null}
        </Card>
      ))}
    </View>
  );
}
