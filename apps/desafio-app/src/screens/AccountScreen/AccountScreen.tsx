import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AccountCard } from '../../components/AccountCard';
import { ShowNameSwitch } from '../../components/ShowNameSwitch';
import { BackHeader, Button, Screen } from '../../components/ui';
import { useParticipant } from '../../context';
import { useMessages } from '../../hooks';
import { challengeColors, font } from '../../theme';

const accountScreenStyles = StyleSheet.create({
  anonymous: { gap: 10 },
  hint: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});

/** "Your account", from the person button: Google, an email code, or staying anonymous. */
export function AccountScreen(): React.JSX.Element {
  const router = useRouter();
  const { locale, messages } = useMessages();
  const { me } = useParticipant();
  const { participant } = messages;
  return (
    <Screen gap={20}>
      <BackHeader icon="close" title={messages.nav.account} />
      <AccountCard locale={locale} messages={messages}>
        {me?.registered ? <ShowNameSwitch messages={participant} /> : null}
      </AccountCard>
      {me?.registered ? null : (
        <View style={accountScreenStyles.anonymous}>
          <Button
            label={participant.stayAnonymous}
            onPress={() => router.back()}
            variant="ghost"
          />
          <Text style={accountScreenStyles.hint}>
            {participant.anonymousHint}
          </Text>
        </View>
      )}
    </Screen>
  );
}
