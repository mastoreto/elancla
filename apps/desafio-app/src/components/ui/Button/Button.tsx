import type { ChallengeIconName } from '@ancla/site-ui/challengeIcons';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { challengeColors, font, radii } from '../../../theme';
import { Icon } from '../../Icon';

type ButtonVariant = 'primary' | 'sun' | 'outline' | 'danger' | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** An icon after the label (an arrow) or before it (a check, a trash can). */
  icon?: ChallengeIconName;
  iconPosition?: 'start' | 'end';
  /** A mark drawn before the label that is not one of the icons (the Google "G"). */
  leading?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  /** `link` for buttons that leave the app (a website, the system settings). */
  accessibilityRole?: 'button' | 'link';
}

const buttonStyles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: radii.pill,
    paddingHorizontal: 22,
  },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
  label: { ...font.bold, fontSize: 16 },
});

const variantStyles = {
  primary: StyleSheet.create({
    container: { backgroundColor: challengeColors.ink },
    label: { color: challengeColors.paper },
  }),
  sun: StyleSheet.create({
    container: { height: 54, backgroundColor: challengeColors.sun },
    label: { ...font.extrabold, color: challengeColors.ink },
  }),
  outline: StyleSheet.create({
    container: { borderWidth: 2, borderColor: challengeColors.ink },
    label: { ...font.extrabold, fontSize: 15, color: challengeColors.ink },
  }),
  danger: StyleSheet.create({
    container: {
      height: 50,
      borderWidth: 2,
      borderColor: challengeColors.ink,
      backgroundColor: challengeColors.ember,
    },
    label: { ...font.extrabold, fontSize: 15, color: challengeColors.ink },
  }),
  ghost: StyleSheet.create({
    container: { borderWidth: 1.5, borderColor: challengeColors.lineStrong },
    label: { ...font.extrabold, fontSize: 14, color: challengeColors.ink },
  }),
} satisfies Record<ButtonVariant, unknown>;

/** The design's pill buttons: ink, sun, outlined, ember (destructive) and a quiet ghost. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  iconPosition = 'end',
  leading,
  disabled = false,
  loading = false,
  accessibilityRole = 'button',
}: ButtonProps): React.JSX.Element {
  const inactive = disabled || loading;
  const { container, label: labelStyle } = variantStyles[variant];
  const iconNode = icon ? (
    <Icon color={labelStyle.color} name={icon} size={18} strokeWidth={2.4} />
  ) : null;
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        buttonStyles.base,
        container,
        pressed && buttonStyles.pressed,
        inactive && buttonStyles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={labelStyle.color} />
      ) : (
        <>
          {leading}
          {iconPosition === 'start' ? iconNode : null}
          <Text style={[buttonStyles.label, labelStyle]}>{label}</Text>
          {iconPosition === 'end' ? iconNode : null}
        </>
      )}
    </Pressable>
  );
}
