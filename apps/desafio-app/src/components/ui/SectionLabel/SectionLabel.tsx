import { StyleSheet, Text } from 'react-native';
import { challengeColors, font } from '../../../theme';

interface SectionLabelProps {
  children: string;
}

const sectionLabelStyles = StyleSheet.create({
  label: {
    ...font.extrabold,
    color: challengeColors.bark,
    fontSize: 13,
    marginHorizontal: 4,
  },
});

/** The small bark label over a group of cards ("Cuenta", "Evangelios"). */
export function SectionLabel({
  children,
}: SectionLabelProps): React.JSX.Element {
  return (
    <Text accessibilityRole="header" style={sectionLabelStyles.label}>
      {children}
    </Text>
  );
}
