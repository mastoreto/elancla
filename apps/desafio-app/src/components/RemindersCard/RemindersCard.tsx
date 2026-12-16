import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useReminders } from '../../context';
import type { AppMessages } from '../../i18n';
import {
  REMINDERS_MAX,
  type ReminderPrefs,
  requestNotificationPermission,
} from '../../notifications';
import { challengeColors, font } from '../../theme';
import { interpolate } from '../../utils/interpolate';
import {
  activeTimes,
  addReminder,
  hasActiveNotice,
  newReminder,
  removeReminder,
  updateReminder,
} from '../../utils/reminderList';
import { Icon } from '../Icon';
import { Button, Card, Toggle } from '../ui';
import { ReminderRow } from './components/ReminderRow';

interface RemindersCardProps {
  /** The edition's default reminder hour, for the reminders the person adds. */
  defaultHour: number;
  messages: AppMessages;
}

const remindersCardStyles = StyleSheet.create({
  list: { gap: 12 },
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
  help: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 13,
    lineHeight: 19,
  },
});

/**
 * The reminders (D-64): up to three local notifications, each with its own hour, minutes and
 * switch, plus the separate "today's devotional is out" notice. No server involved.
 */
export function RemindersCard({
  defaultHour,
  messages,
}: RemindersCardProps): React.JSX.Element {
  const { participant: text, settings } = messages;
  const { prefs, hasPeriod, update } = useReminders();
  const [denied, setDenied] = useState(false);
  const [draft] = useState(() => newReminder(defaultHour));

  /** Saves the change; turning something on first needs the notification permission. */
  async function commit(next: ReminderPrefs): Promise<void> {
    if (hasActiveNotice(next) && !hasActiveNotice(prefs)) {
      const granted = await requestNotificationPermission();
      setDenied(!granted);
      if (!granted) return;
    }
    await update(next);
  }

  // The first reminder is always on screen (switched off) so there is something to turn on.
  const reminders = prefs.reminders.length > 0 ? prefs.reminders : [draft];
  const times = activeTimes(prefs);

  return (
    <Card>
      <View style={remindersCardStyles.list}>
        {reminders.map((reminder, index) => (
          <ReminderRow
            decreaseLabel={settings.stepDown}
            hourLabel={text.reminderHour}
            increaseLabel={settings.stepUp}
            key={reminder.id}
            minuteLabel={settings.reminderMinute}
            onChange={(patch) =>
              void commit(
                prefs.reminders.length > 0
                  ? updateReminder(prefs, reminder.id, patch)
                  : { ...prefs, reminders: [{ ...reminder, ...patch }] }
              )
            }
            onRemove={() => void commit(removeReminder(prefs, reminder.id))}
            reminder={reminder}
            removeLabel={settings.reminderRemove}
            title={interpolate(settings.reminderItem, { n: index + 1 })}
          />
        ))}
      </View>
      {prefs.reminders.length > 0 && prefs.reminders.length < REMINDERS_MAX ? (
        <Button
          label={settings.reminderAdd}
          onPress={() =>
            void commit(addReminder(prefs, newReminder(defaultHour)))
          }
          variant="outline"
        />
      ) : null}
      <View style={remindersCardStyles.row}>
        <View style={remindersCardStyles.tile}>
          <Icon name="bell" strokeWidth={2.2} />
        </View>
        <View style={remindersCardStyles.text}>
          <Text style={remindersCardStyles.label}>
            {settings.releaseNoticeLabel}
          </Text>
          <Text style={remindersCardStyles.status}>
            {settings.releaseNoticeHelp}
          </Text>
        </View>
        <Toggle
          label={settings.releaseNoticeLabel}
          onChange={(releaseNotice) => void commit({ ...prefs, releaseNotice })}
          value={prefs.releaseNotice}
        />
      </View>
      <Text style={remindersCardStyles.status}>
        {times
          ? interpolate(text.remindersActive, { times })
          : settings.reminderOff}
      </Text>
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
