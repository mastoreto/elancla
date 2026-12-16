import type { AdminContextDto } from '@ancla/contracts';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { challengeApi } from '../../api';
import {
  BackHeader,
  Chip,
  Screen,
  Segmented,
  StateMessage,
} from '../../components/ui';
import { useMessages } from '../../hooks';
import { challengeColors, font } from '../../theme';
import { FairPlayPanel } from './components/FairPlayPanel';
import { PenaltiesPanel } from './components/PenaltiesPanel';
import { RankingPanel } from './components/RankingPanel';
import { TeamPanel } from './components/TeamPanel';
import type { PanelProps } from './types';

type PanelId = 'ranking' | 'penalties' | 'fairPlay' | 'team';

const PANELS: Record<PanelId, (props: PanelProps) => React.JSX.Element> = {
  ranking: RankingPanel,
  penalties: PenaltiesPanel,
  fairPlay: FairPlayPanel,
  team: TeamPanel,
};

const churchAdminScreenStyles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  notice: { ...font.bold, color: challengeColors.ink, fontSize: 14 },
  error: { color: challengeColors.ember },
  empty: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 15,
    textAlign: 'center',
  },
});

/**
 * "Administrar" (plan 1.15): the detailed ranking, the penalties (with forgiveness), the fair-play
 * message and the team of administrators. The server decides who sees what on every call; this
 * screen only draws what it answers and shows nothing to someone who administers nothing.
 */
export function ChurchAdminScreen(): React.JSX.Element {
  const { locale, messages } = useMessages();
  const text = messages.churchAdmin;
  const [admin, setAdmin] = useState<AdminContextDto | null | undefined>(
    undefined
  );
  const [panel, setPanel] = useState<PanelId>('ranking');
  const [churchId, setChurchId] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    challengeApi
      .loadAdminContext()
      .then((context) => {
        if (!cancelled) setAdmin(context);
      })
      .catch(() => {
        if (!cancelled) setAdmin(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const Panel = PANELS[panel];
  return (
    <Screen gap={16}>
      <BackHeader title={text.title} />
      {admin === undefined ? <StateMessage loading={messages.loading} /> : null}
      {admin === null ? (
        <Text style={churchAdminScreenStyles.empty}>{text.notAdmin}</Text>
      ) : null}
      {admin ? (
        <>
          {admin.churches.length > 1 ? (
            <View style={churchAdminScreenStyles.chips}>
              <Chip
                label={text.allChurches}
                onPress={() => setChurchId(undefined)}
                selected={churchId === undefined}
              />
              {admin.churches.map((church) => (
                <Chip
                  key={church.id}
                  label={church.name}
                  onPress={() => setChurchId(church.id)}
                  selected={churchId === church.id}
                />
              ))}
            </View>
          ) : null}
          <Segmented
            onChange={(value) => {
              setNotice(null);
              setPanel(value);
            }}
            options={[
              { value: 'ranking', label: text.tabRanking },
              { value: 'penalties', label: text.tabPenalties },
              { value: 'fairPlay', label: text.tabFairPlay },
              { value: 'team', label: text.tabTeam },
            ]}
            value={panel}
          />
          {notice ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[
                churchAdminScreenStyles.notice,
                notice.isError ? churchAdminScreenStyles.error : null,
              ]}
            >
              {notice.text}
            </Text>
          ) : null}
          <Panel
            admin={admin}
            churchId={churchId}
            locale={locale}
            messages={messages}
            notify={(message, isError = false) =>
              setNotice({ text: message, isError })
            }
          />
        </>
      ) : null}
    </Screen>
  );
}
