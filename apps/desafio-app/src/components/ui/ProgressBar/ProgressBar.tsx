import { StyleSheet, View } from 'react-native';
import { challengeColors, radii } from '../../../theme';

interface ProgressBarProps {
  /** 0 to 1. */
  value: number;
  height?: number;
  color?: string;
  trackColor?: string;
  accessibilityLabel?: string;
}

const progressBarStyles = StyleSheet.create({
  track: { overflow: 'hidden', borderRadius: radii.pill },
  fill: { height: '100%', borderRadius: radii.pill },
});

export function ProgressBar({
  value,
  height = 8,
  color = challengeColors.sun,
  trackColor = challengeColors.line,
  accessibilityLabel,
}: ProgressBarProps): React.JSX.Element {
  const ratio = Math.min(Math.max(value, 0), 1);
  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
      style={[progressBarStyles.track, { height, backgroundColor: trackColor }]}
    >
      <View
        style={[
          progressBarStyles.fill,
          { width: `${ratio * 100}%`, backgroundColor: color },
        ]}
      />
    </View>
  );
}
