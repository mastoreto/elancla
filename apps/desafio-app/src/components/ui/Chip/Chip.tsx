import { Pressable, StyleSheet, Text } from 'react-native';
import { challengeColors, font, radii } from '../../../theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}

const chipStyles = StyleSheet.create({
  base: {
    height: 38,
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: 'rgba(31,42,48,0.2)',
    paddingHorizontal: 16,
  },
  selected: {
    borderColor: challengeColors.ink,
    backgroundColor: challengeColors.ink,
  },
  label: { ...font.bold, fontSize: 14, color: challengeColors.ink },
  labelSelected: { color: challengeColors.paper },
});

/** A pill to pick one option of a row (a filter, an hour). */
export function Chip({
  label,
  selected = false,
  onPress,
  accessibilityLabel,
}: ChipProps): React.JSX.Element {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[chipStyles.base, selected && chipStyles.selected]}
    >
      <Text style={[chipStyles.label, selected && chipStyles.labelSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}
