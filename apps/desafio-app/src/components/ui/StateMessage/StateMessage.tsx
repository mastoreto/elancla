import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../theme';
import { Button } from '../Button';

interface StateMessageProps {
  /** A spinner with this text while something loads. */
  loading?: string;
  message?: string;
  retryLabel?: string;
  onRetry?: () => void;
}

const stateMessageStyles = StyleSheet.create({
  container: { alignItems: 'center', gap: 16, paddingVertical: 48 },
  text: {
    ...font.semibold,
    color: challengeColors.ink,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
});

/** The loading and error states of a screen. */
export function StateMessage({
  loading,
  message,
  retryLabel,
  onRetry,
}: StateMessageProps): React.JSX.Element {
  return (
    <View accessibilityLiveRegion="polite" style={stateMessageStyles.container}>
      {loading ? <ActivityIndicator color={challengeColors.bark} /> : null}
      <Text style={stateMessageStyles.text}>{loading ?? message}</Text>
      {onRetry && retryLabel ? (
        <Button label={retryLabel} onPress={onRetry} variant="outline" />
      ) : null}
    </View>
  );
}
