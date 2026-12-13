import type { DayStatus } from '@ancla/contracts/challenges/dayStatus';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

interface DayCalendarProps {
  statuses: DayStatus[];
  labels: { read: string; pending: string; today: string };
  dayLabel: (day: number) => string;
}

const COLUMNS = 8;
const GAP = 6;

const cellTone = StyleSheet.create({
  read: { backgroundColor: challengeColors.sky },
  missed: {
    backgroundColor: challengeColors.emberTint,
    borderWidth: 1.5,
    borderStyle: 'dashed' as const,
    borderColor: challengeColors.ember,
  },
  today: { backgroundColor: challengeColors.sun },
  future: { backgroundColor: 'rgba(31,42,48,0.05)' },
} satisfies Record<DayStatus, object>);

const dayCalendarStyles = StyleSheet.create({
  container: {
    gap: 12,
    borderRadius: 24,
    backgroundColor: challengeColors.surface,
    padding: 16,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  number: { ...font.extrabold, color: challengeColors.ink, fontSize: 12 },
  numberFuture: { color: 'rgba(31,42,48,0.45)' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendBox: { width: 12, height: 12, borderRadius: 4 },
  legendText: { ...font.bold, color: challengeColors.bark, fontSize: 12 },
});

/** Every day of the edition as a tile, eight to a row, colored by what the participant did. */
export function DayCalendar({
  statuses,
  labels,
  dayLabel,
}: DayCalendarProps): React.JSX.Element {
  const legend: [DayStatus, string][] = [
    ['read', labels.read],
    ['missed', labels.pending],
    ['today', labels.today],
  ];
  // Eight square cells to a row: their side comes from the grid's measured width.
  const [cell, setCell] = useState(0);
  return (
    <View style={dayCalendarStyles.container}>
      <View
        onLayout={({ nativeEvent }) =>
          setCell((nativeEvent.layout.width - (COLUMNS - 1) * GAP) / COLUMNS)
        }
        style={dayCalendarStyles.grid}
      >
        {statuses.map((status, index) => (
          <View
            accessibilityLabel={`${dayLabel(index + 1)}: ${status === 'read' ? labels.read : status === 'today' ? labels.today : labels.pending}`}
            accessible
            // biome-ignore lint/suspicious/noArrayIndexKey: the day number is the identity
            key={index}
            style={[
              dayCalendarStyles.cell,
              cellTone[status],
              { width: cell, height: cell },
            ]}
          >
            <Text
              style={[
                dayCalendarStyles.number,
                status === 'future' && dayCalendarStyles.numberFuture,
              ]}
            >
              {index + 1}
            </Text>
          </View>
        ))}
      </View>
      <View style={dayCalendarStyles.legend}>
        {legend.map(([status, label]) => (
          <View key={status} style={dayCalendarStyles.legendItem}>
            <View style={[dayCalendarStyles.legendBox, cellTone[status]]} />
            <Text style={dayCalendarStyles.legendText}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
