import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../../../components/Icon';
import { Button } from '../../../../components/ui';
import { challengeColors, font } from '../../../../theme';

interface ThinkCardProps {
  title: string;
  /** "3 preguntas · hasta +20 pts". */
  meta: string;
  text: string;
  cta: string;
  onPress: () => void;
}

const thinkCardStyles = StyleSheet.create({
  container: {
    gap: 14,
    marginHorizontal: -8,
    borderRadius: 28,
    backgroundColor: challengeColors.sky,
    padding: 22,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: challengeColors.paper,
  },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 20 },
  meta: {
    ...font.semibold,
    color: challengeColors.ink,
    fontSize: 14,
    marginTop: 2,
  },
  text: {
    ...font.regular,
    color: challengeColors.ink,
    fontSize: 15,
    lineHeight: 23,
  },
});

/** "Para pensar": the questions of the reading, with what they give and the way in. */
export function ThinkCard({
  title,
  meta,
  text,
  cta,
  onPress,
}: ThinkCardProps): React.JSX.Element {
  return (
    <View style={thinkCardStyles.container}>
      <View style={thinkCardStyles.head}>
        <View style={thinkCardStyles.tile}>
          <Icon name="quiz" size={24} strokeWidth={2.2} />
        </View>
        <View>
          <Text accessibilityRole="header" style={thinkCardStyles.title}>
            {title}
          </Text>
          <Text style={thinkCardStyles.meta}>{meta}</Text>
        </View>
      </View>
      <Text style={thinkCardStyles.text}>{text}</Text>
      <Button label={cta} onPress={onPress} />
    </View>
  );
}
