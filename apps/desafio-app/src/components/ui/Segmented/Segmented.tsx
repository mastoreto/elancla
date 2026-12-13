import { Pressable, StyleSheet, Text, View } from 'react-native';
import { challengeColors, font, radii } from '../../../theme';

interface SegmentedProps<Value extends string> {
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
  /** `onColor` on a colored header: a darker track and a paper selection. */
  tone?: 'paper' | 'onColor';
}

const segmentedStyles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    gap: 4,
    borderRadius: radii.pill,
    backgroundColor: challengeColors.line,
    padding: 4,
  },
  trackOnColor: { backgroundColor: 'rgba(31,42,48,0.12)' },
  option: {
    flex: 1,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  optionOnColor: { height: 38 },
  selected: { backgroundColor: challengeColors.ink },
  selectedOnColor: { backgroundColor: challengeColors.paper },
  label: { ...font.extrabold, fontSize: 14, color: challengeColors.ink },
  labelOnColor: { fontSize: 13 },
  labelSelected: { color: challengeColors.paper },
});

/** Two to four views of the same screen (stats or achievements, a ranking period, a testament). */
export function Segmented<Value extends string>({
  options,
  value,
  onChange,
  tone = 'paper',
}: SegmentedProps<Value>): React.JSX.Element {
  const onColor = tone === 'onColor';
  return (
    <View
      accessibilityRole="tablist"
      style={[segmentedStyles.track, onColor && segmentedStyles.trackOnColor]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[
              segmentedStyles.option,
              onColor && segmentedStyles.optionOnColor,
              selected &&
                (onColor
                  ? segmentedStyles.selectedOnColor
                  : segmentedStyles.selected),
            ]}
          >
            <Text
              style={[
                segmentedStyles.label,
                onColor && segmentedStyles.labelOnColor,
                selected && !onColor && segmentedStyles.labelSelected,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
