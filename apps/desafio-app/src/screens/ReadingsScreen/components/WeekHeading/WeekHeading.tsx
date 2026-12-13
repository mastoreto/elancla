import { StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

interface WeekHeadingProps {
  title: string;
  detail: string;
  /** A week not released yet: the title goes bark. */
  upcoming?: boolean;
}

const weekHeadingStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 18 },
  upcoming: { color: challengeColors.bark },
  detail: { ...font.bold, color: challengeColors.bark, fontSize: 13 },
});

export function WeekHeading({
  title,
  detail,
  upcoming = false,
}: WeekHeadingProps): React.JSX.Element {
  return (
    <View style={weekHeadingStyles.container}>
      <Text
        accessibilityRole="header"
        style={[
          weekHeadingStyles.title,
          upcoming && weekHeadingStyles.upcoming,
        ]}
      >
        {title}
      </Text>
      <Text style={weekHeadingStyles.detail}>{detail}</Text>
    </View>
  );
}
