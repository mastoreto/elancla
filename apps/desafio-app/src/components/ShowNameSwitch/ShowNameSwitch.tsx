import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { challengeApi } from '../../api';
import { useParticipant } from '../../context';
import { challengeColors, font } from '../../theme';
import { Toggle } from '../ui';

interface ShowNameSwitchProps {
  messages: { showNameLabel: string; showNameHelp: string };
}

const showNameSwitchStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  text: { flex: 1, gap: 3 },
  label: { ...font.bold, color: challengeColors.ink, fontSize: 15 },
  help: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 13,
    lineHeight: 19,
  },
});

/** Whether the ranking shows the participant's name or «Anónimo». */
export function ShowNameSwitch({
  messages,
}: ShowNameSwitchProps): React.JSX.Element {
  const { me, setMe } = useParticipant();
  const [saving, setSaving] = useState(false);

  async function toggle(value: boolean): Promise<void> {
    setSaving(true);
    try {
      const next = await challengeApi.setShowNameInRanking(value);
      if (next) setMe(next);
    } catch {
      // The switch keeps its last saved value.
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={showNameSwitchStyles.row}>
      <View style={showNameSwitchStyles.text}>
        <Text style={showNameSwitchStyles.label}>{messages.showNameLabel}</Text>
        <Text style={showNameSwitchStyles.help}>{messages.showNameHelp}</Text>
      </View>
      <Toggle
        disabled={saving}
        label={messages.showNameLabel}
        onChange={(value) => void toggle(value)}
        value={me?.showNameInRanking ?? false}
      />
    </View>
  );
}
