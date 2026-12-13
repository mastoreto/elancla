import type { ChallengeIconName } from '@ancla/site-ui/challengeIcons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useMessages } from '../../../hooks/useMessages';
import { challengeColors, font } from '../../../theme';
import { RoundButton } from '../RoundButton';

interface BackHeaderProps {
  title: string;
  /** `close` for screens that open from below (the book picker). */
  icon?: Extract<ChallengeIconName, 'chevronLeft' | 'close'>;
}

const backHeaderStyles = StyleSheet.create({
  container: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginHorizontal: -8,
  },
  title: {
    ...font.display,
    flex: 1,
    color: challengeColors.ink,
    fontSize: 26,
    lineHeight: 30,
  },
});

/** Back (or close) and the screen's title, for screens outside the tabs. */
export function BackHeader({
  title,
  icon = 'chevronLeft',
}: BackHeaderProps): React.JSX.Element {
  const router = useRouter();
  const { messages } = useMessages();
  return (
    <View style={backHeaderStyles.container}>
      <RoundButton
        icon={icon}
        iconSize={icon === 'close' ? 20 : 22}
        label={messages.back}
        onPress={() =>
          router.canGoBack() ? router.back() : router.navigate('/')
        }
        strokeWidth={icon === 'close' ? 2.6 : 2.4}
      />
      <Text
        // Titles wrap whole words: Android would otherwise hyphenate them.
        accessibilityRole="header"
        android_hyphenationFrequency="none"
        style={backHeaderStyles.title}
      >
        {title}
      </Text>
    </View>
  );
}
