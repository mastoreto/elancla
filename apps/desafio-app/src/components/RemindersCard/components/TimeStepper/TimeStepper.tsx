import { Pressable, StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

interface TimeStepperProps {
  label: string;
  /** What is shown, already formatted (`07`). */
  display: string;
  onStep: (delta: 1 | -1) => void;
  increaseLabel: string;
  decreaseLabel: string;
  disabled?: boolean;
}

const timeStepperStyles = StyleSheet.create({
  container: { flex: 1, gap: 6 },
  label: { ...font.bold, color: challengeColors.ink, fontSize: 13 },
  control: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(31,42,48,0.16)',
    backgroundColor: challengeColors.paper,
  },
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { ...font.extrabold, color: challengeColors.ink, fontSize: 20 },
  value: { ...font.extrabold, color: challengeColors.ink, fontSize: 17 },
  disabled: { opacity: 0.5 },
});

/** A value moved up and down with two buttons (hours, or minutes in steps of five). */
export function TimeStepper({
  label,
  display,
  onStep,
  increaseLabel,
  decreaseLabel,
  disabled = false,
}: TimeStepperProps): React.JSX.Element {
  return (
    <View style={timeStepperStyles.container}>
      <Text style={timeStepperStyles.label}>{label}</Text>
      <View
        accessibilityLabel={`${label}: ${display}`}
        style={[
          timeStepperStyles.control,
          disabled && timeStepperStyles.disabled,
        ]}
      >
        <Pressable
          accessibilityLabel={`${decreaseLabel} ${label}`}
          accessibilityRole="button"
          disabled={disabled}
          onPress={() => onStep(-1)}
          style={timeStepperStyles.button}
        >
          <Text style={timeStepperStyles.buttonText}>−</Text>
        </Pressable>
        <Text style={timeStepperStyles.value}>{display}</Text>
        <Pressable
          accessibilityLabel={`${increaseLabel} ${label}`}
          accessibilityRole="button"
          disabled={disabled}
          onPress={() => onStep(1)}
          style={timeStepperStyles.button}
        >
          <Text style={timeStepperStyles.buttonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}
