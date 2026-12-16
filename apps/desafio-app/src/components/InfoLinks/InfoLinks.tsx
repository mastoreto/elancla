import type { ChallengeIconName } from '@ancla/site-ui/challengeIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../theme';
import { Icon } from '../Icon';

interface InfoLink {
  label: string;
  icon: ChallengeIconName;
  onPress: () => void;
}

interface InfoLinksProps {
  links: InfoLink[];
  /** "Versión 0.3.0", under the links (optional). */
  footer?: string;
}

const infoLinksStyles = StyleSheet.create({
  card: {
    borderRadius: 24,
    backgroundColor: challengeColors.surface,
    paddingVertical: 6,
  },
  link: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
  },
  pressed: { opacity: 0.7 },
  label: { ...font.bold, flex: 1, color: challengeColors.ink, fontSize: 15 },
  footer: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 12,
    marginHorizontal: 4,
  },
});

/** The information rows: how points work, the challenge, the church and the privacy policy. */
export function InfoLinks({
  links,
  footer,
}: InfoLinksProps): React.JSX.Element {
  return (
    <>
      <View style={infoLinksStyles.card}>
        {links.map((link) => (
          <Pressable
            accessibilityRole="link"
            key={link.label}
            onPress={link.onPress}
            style={({ pressed }) => [
              infoLinksStyles.link,
              pressed && infoLinksStyles.pressed,
            ]}
          >
            <Icon name={link.icon} size={20} />
            <Text style={infoLinksStyles.label}>{link.label}</Text>
            <Icon
              color={challengeColors.bark}
              name="chevronRight"
              size={18}
              strokeWidth={2.4}
            />
          </Pressable>
        ))}
      </View>
      {footer ? <Text style={infoLinksStyles.footer}>{footer}</Text> : null}
    </>
  );
}
