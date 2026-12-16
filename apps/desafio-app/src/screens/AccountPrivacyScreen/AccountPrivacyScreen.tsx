import { StyleSheet, Text } from 'react-native';
import { BackHeader, Screen, SectionLabel } from '../../components/ui';
import { useMessages } from '../../hooks';
import { challengeColors, font } from '../../theme';
import { DeleteDataCard } from './components/DeleteDataCard';

const accountPrivacyScreenStyles = StyleSheet.create({
  intro: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 14,
    lineHeight: 21,
  },
});

/** Where the destructive options live: a screen of their own, so nobody taps them by accident. */
export function AccountPrivacyScreen(): React.JSX.Element {
  const { messages } = useMessages();
  const text = messages.accountPrivacy;
  return (
    <Screen gap={24}>
      <BackHeader title={text.title} />
      <Text style={accountPrivacyScreenStyles.intro}>{text.intro}</Text>
      <SectionLabel>{messages.settings.yourData}</SectionLabel>
      <DeleteDataCard messages={messages} />
    </Screen>
  );
}
