import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useReminders } from '../../context';
import type { AppMessages } from '../../i18n';
import { requestNotificationPermission } from '../../notifications';
import { challengeColors, font } from '../../theme';
import { formatHour } from '../../utils/formatDate';
import { interpolate } from '../../utils/interpolate';
import { Icon } from '../Icon';
import { Button, Card, Toggle } from '../ui';

interface RemindersCardProps {
  /** The edition's default reminder hour. */
  defaultHour: number;
  messages: AppMessages;
}

// The three quick hours of the design; "Otra" opens every hour of the day.
const QUICK_HOURS = [8, 13, 20] as const;
const ALL_HOURS = Array.from({ length: 24 }, (_, hour) => hour);

const remindersCardStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  tile: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: challengeColors.sunTint,
  },
  text: { flex: 1, gap: 3 },
  label: { ...font.bold, color: challengeColors.ink, fontSize: 15 },
  status: { ...font.semibold, color: challengeColors.bark, fontSize: 13 },
  hours: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hour: {
    flexBasis: '22%',
    flexGrow: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(31,42,48,0.16)',
    backgroundColor: challengeColors.paper,
  },
  hourSelected: {
    borderWidth: 2,
    borderColor: challengeColors.ink,
    backgroundColor: challengeColors.sky,
  },
  hourText: { ...font.extrabold, color: challengeColors.ink, fontSize: 14 },
  help: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 13,
    lineHeight: 19,
  },
});

/** The daily reminder (D-64): a local notification at the chosen hour, with no server involved. */
export function RemindersCard({
  defaultHour,
  messages,
}: RemindersCardProps): React.JSX.Element {
  const { participant: text, settings } = messages;
  const { prefs, hasPeriod, update } = useReminders();
  const [hour, setHour] = useState(prefs?.hour ?? defaultHour);
  const [denied, setDenied] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const enabled = prefs?.enabled ?? false;
  const activeHour = enabled ? (prefs?.hour ?? hour) : hour;
  const isQuick = (QUICK_HOURS as readonly number[]).includes(activeHour);

  async function toggle(next: boolean): Promise<void> {
    if (!next) {
      await update({ enabled: false, hour: activeHour });
      return;
    }
    const granted = await requestNotificationPermission();
    setDenied(!granted);
    if (granted) await update({ enabled: true, hour });
  }

  async function pickHour(next: number): Promise<void> {
    setHour(next);
    setShowAll(false);
    if (enabled) await update({ enabled: true, hour: next });
  }

  const hourButton = (value: number | 'other') => {
    const selected =
      value === 'other' ? !isQuick || showAll : value === activeHour;
    return (
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        key={value}
        onPress={() =>
          value === 'other' ? setShowAll((open) => !open) : void pickHour(value)
        }
        style={[
          remindersCardStyles.hour,
          selected && remindersCardStyles.hourSelected,
        ]}
      >
        <Text style={remindersCardStyles.hourText}>
          {value === 'other'
            ? isQuick
              ? settings.hourOther
              : formatHour(activeHour)
            : `${value}:00`}
        </Text>
      </Pressable>
    );
  };

  return (
    <Card>
      <View style={remindersCardStyles.row}>
        <View style={remindersCardStyles.tile}>
          <Icon name="bell" strokeWidth={2.2} />
        </View>
        <View style={remindersCardStyles.text}>
          <Text style={remindersCardStyles.label}>
            {settings.reminderLabel}
          </Text>
          <Text style={remindersCardStyles.status}>
            {enabled
              ? interpolate(text.remindersActive, {
                  hour: formatHour(activeHour),
                })
              : settings.reminderOff}
          </Text>
        </View>
        <Toggle
          label={text.remindersTitle}
          onChange={(value) => void toggle(value)}
          value={enabled}
        />
      </View>
      <View accessibilityRole="radiogroup" style={remindersCardStyles.hours}>
        {QUICK_HOURS.map(hourButton)}
        {hourButton('other')}
      </View>
      {showAll ? (
        <View accessibilityRole="radiogroup" style={remindersCardStyles.hours}>
          {ALL_HOURS.filter(
            (value) => !(QUICK_HOURS as readonly number[]).includes(value)
          ).map(hourButton)}
        </View>
      ) : null}
      <Text style={remindersCardStyles.help}>{text.remindersText}</Text>
      {!hasPeriod ? (
        <Text style={remindersCardStyles.help}>{text.remindersOutside}</Text>
      ) : null}
      {denied ? (
        <>
          <Text style={remindersCardStyles.help}>{text.remindersDenied}</Text>
          <Button
            accessibilityRole="link"
            label={text.remindersOpenSettings}
            onPress={() => void Linking.openSettings()}
            variant="outline"
          />
        </>
      ) : null}
    </Card>
  );
}
