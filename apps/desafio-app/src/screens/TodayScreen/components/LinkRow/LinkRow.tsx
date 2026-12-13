import type { ChallengeIconName } from '@ancla/site-ui/challengeIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../../../components/Icon';
import { challengeColors, font, shadows } from '../../../../theme';

interface LinkRowProps {
  icon: ChallengeIconName;
  /** Background of the icon tile. */
  tint: string;
  title: string;
  text: string;
  onPress: () => void;
}

const linkRowStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 20,
    backgroundColor: challengeColors.surface,
    padding: 14,
    ...shadows.soft,
  },
  pressed: { opacity: 0.85 },
  tile: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  text: { flex: 1, gap: 2 },
  title: { ...font.bold, color: challengeColors.ink, fontSize: 16 },
  detail: { ...font.semibold, color: challengeColors.bark, fontSize: 13 },
});

/** A white row that opens another screen: icon tile, title, one line of detail and a chevron. */
export function LinkRow({
  icon,
  tint,
  title,
  text,
  onPress,
}: LinkRowProps): React.JSX.Element {
  return (
    <Pressable
      accessibilityHint={text}
      accessibilityLabel={title}
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => [
        linkRowStyles.container,
        pressed && linkRowStyles.pressed,
      ]}
    >
      <View style={[linkRowStyles.tile, { backgroundColor: tint }]}>
        <Icon name={icon} />
      </View>
      <View style={linkRowStyles.text}>
        <Text style={linkRowStyles.title}>{title}</Text>
        <Text style={linkRowStyles.detail}>{text}</Text>
      </View>
      <Icon name="chevronRight" size={20} />
    </Pressable>
  );
}
