import type { DayStatus } from '@ancla/contracts/challenges/dayStatus';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

interface WeekDay {
  day: number;
  weekday: string;
  status: DayStatus;
  slug: string | null;
  label: string;
}

interface WeekStripProps {
  days: WeekDay[];
}

const DOT = 40;

const dotTone = StyleSheet.create({
  read: { backgroundColor: challengeColors.sky },
  missed: {
    backgroundColor: challengeColors.emberTint,
    borderWidth: 2,
    borderStyle: 'dashed' as const,
    borderColor: challengeColors.ember,
  },
  today: {
    backgroundColor: challengeColors.sun,
    boxShadow: `0 0 0 3px ${challengeColors.paper}, 0 0 0 5px ${challengeColors.ink}`,
  },
  future: { borderWidth: 2, borderColor: challengeColors.lineStrong },
} satisfies Record<DayStatus, object>);

const weekStripStyles = StyleSheet.create({
  container: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  weekday: { ...font.bold, color: challengeColors.bark, fontSize: 12 },
  dot: {
    width: DOT,
    height: DOT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: DOT / 2,
  },
  number: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  numberFuture: { color: challengeColors.bark },
});

/** The seven days of the current week with their weekday, colored by what the participant did. */
export function WeekStrip({ days }: WeekStripProps): React.JSX.Element {
  const router = useRouter();
  return (
    <View style={weekStripStyles.container}>
      {days.map((item) => (
        <Pressable
          accessibilityLabel={item.label}
          accessibilityRole={item.slug ? 'link' : 'text'}
          disabled={!item.slug}
          key={item.day}
          onPress={() => router.push(`/dia/${item.slug}`)}
          style={weekStripStyles.day}
        >
          <Text style={weekStripStyles.weekday}>{item.weekday}</Text>
          <View style={[weekStripStyles.dot, dotTone[item.status]]}>
            <Text
              style={[
                weekStripStyles.number,
                item.status === 'future' && weekStripStyles.numberFuture,
              ]}
            >
              {item.day}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
