import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { challengeColors, radii } from '../../../theme';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  /** `link` for buttons that leave the app (a website, the system settings). */
  accessibilityRole?: 'button' | 'link';
}

const buttonStyles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: radii.pill,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderWidth: 2,
  },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
  label: { fontSize: 16, fontWeight: '700' },
});

const variantStyles = {
  primary: StyleSheet.create({
    container: {
      backgroundColor: challengeColors.ink,
      borderColor: challengeColors.ink,
    },
    label: { color: challengeColors.paper },
  }),
  secondary: StyleSheet.create({
    container: {
      backgroundColor: 'transparent',
      borderColor: challengeColors.ink,
    },
    label: { color: challengeColors.ink },
  }),
  danger: StyleSheet.create({
    container: {
      backgroundColor: 'transparent',
      borderColor: challengeColors.ember,
    },
    label: { color: challengeColors.ember },
  }),
} satisfies Record<ButtonVariant, unknown>;

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  accessibilityRole = 'button',
}: ButtonProps): React.JSX.Element {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        buttonStyles.base,
        variantStyles[variant].container,
        pressed && buttonStyles.pressed,
        inactive && buttonStyles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variantStyles[variant].label.color} />
      ) : (
        <Text style={[buttonStyles.label, variantStyles[variant].label]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
