import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Reminder } from '../../../../notifications';
import { challengeColors, font } from '../../../../theme';
import { shiftHour, shiftMinute } from '../../../../utils/reminderList';
import { Icon } from '../../../Icon';
import { Toggle } from '../../../ui';
import { TimeStepper } from '../TimeStepper';

interface ReminderRowProps {
  reminder: Reminder;
  title: string;
  hourLabel: string;
  minuteLabel: string;
  removeLabel: string;
  increaseLabel: string;
  decreaseLabel: string;
  onChange: (patch: Partial<Omit<Reminder, 'id'>>) => void;
  onRemove: () => void;
}

const reminderRowStyles = StyleSheet.create({
  container: {
    gap: 12,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(31,42,48,0.1)',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  tile: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: challengeColors.sunTint,
  },
  title: { ...font.bold, color: challengeColors.ink, flex: 1, fontSize: 15 },
  times: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  remove: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(31,42,48,0.16)',
  },
});

const pad = (value: number) => String(value).padStart(2, '0');

/** One reminder: its switch, its hour and minutes, and a button to remove it. */
export function ReminderRow({
  reminder,
  title,
  hourLabel,
  minuteLabel,
  removeLabel,
  increaseLabel,
  decreaseLabel,
  onChange,
  onRemove,
}: ReminderRowProps): React.JSX.Element {
  return (
    <View style={reminderRowStyles.container}>
      <View style={reminderRowStyles.head}>
        <View style={reminderRowStyles.tile}>
          <Icon name="bell" strokeWidth={2.2} />
        </View>
        <Text style={reminderRowStyles.title}>{title}</Text>
        <Toggle
          label={title}
          onChange={(enabled) => onChange({ enabled })}
          value={reminder.enabled}
        />
      </View>
      <View style={reminderRowStyles.times}>
        <TimeStepper
          decreaseLabel={decreaseLabel}
          display={pad(reminder.hour)}
          increaseLabel={increaseLabel}
          label={hourLabel}
          onStep={(delta) =>
            onChange({ hour: shiftHour(reminder.hour, delta) })
          }
        />
        <TimeStepper
          decreaseLabel={decreaseLabel}
          display={pad(reminder.minute)}
          increaseLabel={increaseLabel}
          label={minuteLabel}
          onStep={(delta) =>
            onChange({ minute: shiftMinute(reminder.minute, delta) })
          }
        />
        <Pressable
          accessibilityLabel={removeLabel}
          accessibilityRole="button"
          onPress={onRemove}
          style={reminderRowStyles.remove}
        >
          <Icon name="trash" />
        </Pressable>
      </View>
    </View>
  );
}
