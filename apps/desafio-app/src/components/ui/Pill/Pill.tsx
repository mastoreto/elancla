import { StyleSheet, Text } from 'react-native';
import { challengeColors, radii } from '../../../theme';

type PillTone = 'ink' | 'sky' | 'sun';

interface PillProps {
  label: string;
  tone?: PillTone;
}

const pillStyles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 3,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
});

const toneStyles = StyleSheet.create({
  ink: { backgroundColor: challengeColors.ink, color: challengeColors.paper },
  sky: { backgroundColor: challengeColors.sky, color: challengeColors.ink },
  sun: { backgroundColor: challengeColors.sun, color: challengeColors.ink },
});

export function Pill({ label, tone = 'ink' }: PillProps): React.JSX.Element {
  return <Text style={[pillStyles.base, toneStyles[tone]]}>{label}</Text>;
}
