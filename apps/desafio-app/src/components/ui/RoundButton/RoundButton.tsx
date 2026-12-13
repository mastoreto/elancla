import type { ChallengeIconName } from '@ancla/site-ui/challengeIcons';
import { Pressable, StyleSheet } from 'react-native';
import { challengeColors, shadows } from '../../../theme';
import { Icon } from '../../Icon';

type RoundButtonTone = 'plain' | 'white' | 'onColor' | 'quiet';

interface RoundButtonProps {
  icon: ChallengeIconName;
  label: string;
  onPress: () => void;
  tone?: RoundButtonTone;
  size?: number;
  iconSize?: number;
  strokeWidth?: number;
}

const toneStyles = StyleSheet.create({
  plain: {},
  white: { backgroundColor: challengeColors.surface, ...shadows.soft },
  onColor: { backgroundColor: challengeColors.paperSoft },
  quiet: { backgroundColor: 'rgba(31,42,48,0.06)' },
} satisfies Record<RoundButtonTone, object>);

const roundButtonStyles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
});

/** A round icon-only button (back, close, settings); `label` is what screen readers say. */
export function RoundButton({
  icon,
  label,
  onPress,
  tone = 'plain',
  size = 44,
  iconSize = 22,
  strokeWidth = 2.4,
}: RoundButtonProps): React.JSX.Element {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        roundButtonStyles.base,
        { width: size, height: size, borderRadius: size / 2 },
        toneStyles[tone],
        pressed && roundButtonStyles.pressed,
      ]}
    >
      <Icon name={icon} size={iconSize} strokeWidth={strokeWidth} />
    </Pressable>
  );
}
