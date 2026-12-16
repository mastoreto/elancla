import type { FairPlaySettingsDto } from '@ancla/contracts';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { challengeApi } from '../../../../api';
import { ChurchField } from '../../../../components/ChurchField';
import { Button, Card, StateMessage, Toggle } from '../../../../components/ui';
import { challengeColors, font } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';
import { useAdminPanel } from '../../hooks/useAdminPanel';
import type { PanelProps } from '../../types';

const LOCALES = ['es', 'en', 'pt'] as const;

const fairPlayPanelStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  label: { ...font.bold, flex: 1, color: challengeColors.ink, fontSize: 15 },
  note: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 13,
    lineHeight: 19,
  },
  empty: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 15,
    textAlign: 'center',
  },
});

/**
 * The fair-play message of a church: on or off, and its text in each language. Blank = the default
 * text. Turning it off only hides the notice: the quiz rules (time, leaves) still apply.
 */
export function FairPlayPanel({
  messages,
  admin,
  churchId,
  notify,
}: PanelProps): React.JSX.Element {
  const text = messages.churchAdmin;
  const target = churchId ?? admin.churches[0]?.id;
  const { state } = useAdminPanel(
    async () => (target ? challengeApi.loadFairPlay(target) : null),
    [target]
  );
  const [draft, setDraft] = useState<FairPlaySettingsDto | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(state.status === 'ready' ? state.data : null);
  }, [state]);

  async function save(): Promise<void> {
    if (!target || !draft) return;
    setSaving(true);
    try {
      await challengeApi.saveFairPlay(target, {
        enabled: draft.enabled,
        messages: Object.fromEntries(
          Object.entries(draft.messages).map(([locale, message]) => [
            locale,
            message.trim(),
          ])
        ),
      });
      notify(text.saved);
    } catch {
      notify(messages.churches.genericError, true);
    } finally {
      setSaving(false);
    }
  }

  if (state.status === 'loading')
    return <StateMessage loading={messages.loading} />;
  if (state.status === 'error' || !draft) {
    return <Text style={fairPlayPanelStyles.empty}>{text.loadError}</Text>;
  }
  return (
    <Card>
      <View style={fairPlayPanelStyles.row}>
        <Text style={fairPlayPanelStyles.label}>{text.fairPlayEnabled}</Text>
        <Toggle
          label={text.fairPlayEnabled}
          onChange={(enabled) => setDraft({ ...draft, enabled })}
          value={draft.enabled}
        />
      </View>
      <Text style={fairPlayPanelStyles.note}>{text.fairPlayHelp}</Text>
      {LOCALES.map((locale) => (
        <ChurchField
          key={locale}
          label={interpolate(text.fairPlayMessage, {
            language: text.languageNames[locale],
          })}
          maxLength={600}
          multiline
          onChangeText={(value) =>
            setDraft({
              ...draft,
              messages: { ...draft.messages, [locale]: value },
            })
          }
          placeholder={text.fairPlayPlaceholder}
          value={draft.messages[locale] ?? ''}
        />
      ))}
      <Button
        disabled={saving}
        label={text.save}
        onPress={() => void save()}
        variant="primary"
      />
    </Card>
  );
}
