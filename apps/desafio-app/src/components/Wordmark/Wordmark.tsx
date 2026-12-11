import { StyleSheet, Text, View } from 'react-native';
import { challengeColors, displayFont } from '../../theme';

interface WordmarkProps {
  top: string;
  bottom: string;
}

const wordmarkStyles = StyleSheet.create({
  top: {
    ...displayFont,
    color: challengeColors.ember,
    fontSize: 44,
    lineHeight: 44,
  },
  bottom: {
    ...displayFont,
    color: challengeColors.sky,
    fontSize: 64,
    lineHeight: 64,
  },
});

/** "desafío de verano" in the challenge's colors (D-61). */
export function Wordmark({ top, bottom }: WordmarkProps): React.JSX.Element {
  return (
    <View accessible accessibilityRole="header">
      <Text style={wordmarkStyles.top}>{top}</Text>
      <Text style={wordmarkStyles.bottom}>{bottom}</Text>
    </View>
  );
}
