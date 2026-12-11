import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../../../components/ui';
import { useReminders } from '../../../../context';
import type { AppMessages } from '../../../../i18n';
import { requestNotificationPermission } from '../../../../notifications';
import { challengeColors, radii } from '../../../../theme';
import { formatHour } from '../../../../utils/formatDate';
import { interpolate } from '../../../../utils/interpolate';
import { Card } from '../Card';

interface RemindersCardProps {
  /** The edition's default reminder hour. */
  defaultHour: number;
  messages: AppMessages;
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

const remindersCardStyles = StyleSheet.create({
  label: { color: challengeColors.ink, fontSize: 14, fontWeight: '700' },
  hours: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  hour: {
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: challengeColors.ink,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  hourSelected: { backgroundColor: challengeColors.ink },
  hourText: { color: challengeColors.ink, fontSize: 13, fontWeight: '700' },
  hourTextSelected: { color: challengeColors.paper },
  status: { color: challengeColors.bark, fontSize: 14, lineHeight: 20 },
  actions: { gap: 10 },
});

/** The daily reminder (D-64): a local notification at the chosen hour, with no server involved. */
export function RemindersCard({
  defaultHour,
  messages,
}: RemindersCardProps): React.JSX.Element {
  const { participant: text } = messages;
  const { prefs, hasPeriod, update } = useReminders();
  const [hour, setHour] = useState(prefs?.hour ?? defaultHour);
  const [denied, setDenied] = useState(false);
  const enabled = prefs?.enabled ?? false;
  const activeHour = prefs?.hour ?? hour;

  async function toggle(): Promise<void> {
    if (enabled) {
      await update({ enabled: false, hour: activeHour });
      return;
    }
    const granted = await requestNotificationPermission();
    setDenied(!granted);
    if (granted) await update({ enabled: true, hour });
  }

  async function pickHour(next: number): Promise<void> {
    setHour(next);
    if (enabled) await update({ enabled: true, hour: next });
  }

  return (
    <Card text={text.remindersText} title={text.remindersTitle}>
      <Text style={remindersCardStyles.label}>{text.reminderHour}</Text>
      <View style={remindersCardStyles.hours}>
        {HOURS.map((option) => {
          const selected = option === (enabled ? activeHour : hour);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={option}
              onPress={() => void pickHour(option)}
              style={[
                remindersCardStyles.hour,
                selected && remindersCardStyles.hourSelected,
              ]}
            >
              <Text
                style={[
                  remindersCardStyles.hourText,
                  selected && remindersCardStyles.hourTextSelected,
                ]}
              >
                {formatHour(option)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {enabled ? (
        <Text style={remindersCardStyles.status}>
          {interpolate(text.remindersActive, { hour: formatHour(activeHour) })}
        </Text>
      ) : null}
      {!hasPeriod ? (
        <Text style={remindersCardStyles.status}>{text.remindersOutside}</Text>
      ) : null}
      {denied ? (
        <Text style={remindersCardStyles.status}>{text.remindersDenied}</Text>
      ) : null}
      <View style={remindersCardStyles.actions}>
        <Button
          label={enabled ? text.remindersOff : text.remindersOn}
          onPress={() => void toggle()}
          variant={enabled ? 'secondary' : 'primary'}
        />
        {denied ? (
          <Button
            accessibilityRole="link"
            label={text.remindersOpenSettings}
            onPress={() => void Linking.openSettings()}
            variant="secondary"
          />
        ) : null}
      </View>
    </Card>
  );
}
