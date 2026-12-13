import { Pressable, StyleSheet, View } from 'react-native';
import { challengeColors, radii } from '../../../theme';

interface ToggleProps {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}

const KNOB = 24;

const toggleStyles = StyleSheet.create({
  track: {
    width: 52,
    height: 32,
    borderRadius: radii.pill,
    backgroundColor: challengeColors.lineStrong,
    padding: 4,
  },
  trackOn: { backgroundColor: challengeColors.ink },
  knob: {
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: challengeColors.surface,
  },
  knobOn: { alignSelf: 'flex-end', backgroundColor: challengeColors.sky },
  disabled: { opacity: 0.5 },
});

/** The design's switch: ink track and a sky knob when on. */
export function Toggle({
  value,
  onChange,
  label,
  disabled = false,
}: ToggleProps): React.JSX.Element {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => onChange(!value)}
      style={[
        toggleStyles.track,
        value && toggleStyles.trackOn,
        disabled && toggleStyles.disabled,
      ]}
    >
      <View style={[toggleStyles.knob, value && toggleStyles.knobOn]} />
    </Pressable>
  );
}
