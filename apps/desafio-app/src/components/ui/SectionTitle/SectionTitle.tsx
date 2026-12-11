import { StyleSheet, Text } from 'react-native';
import { challengeColors, displayFont } from '../../../theme';

interface SectionTitleProps {
  children: string;
}

const sectionTitleStyles = StyleSheet.create({
  title: {
    ...displayFont,
    color: challengeColors.sky,
    fontSize: 28,
    lineHeight: 32,
    textTransform: 'lowercase',
  },
});

export function SectionTitle({
  children,
}: SectionTitleProps): React.JSX.Element {
  return (
    <Text accessibilityRole="header" style={sectionTitleStyles.title}>
      {children}
    </Text>
  );
}
