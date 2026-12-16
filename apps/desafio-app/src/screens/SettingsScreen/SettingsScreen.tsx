import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { AccountCard } from '../../components/AccountCard';
import { ChurchCard } from '../../components/ChurchCard';
import { InfoLinks } from '../../components/InfoLinks';
import { RemindersCard } from '../../components/RemindersCard';
import { ShowNameSwitch } from '../../components/ShowNameSwitch';
import { BackHeader, Screen, SectionLabel } from '../../components/ui';
import { useChallengeContent } from '../../context';
import { useMessages } from '../../hooks';
import { interpolate } from '../../utils/interpolate';

const REMINDER_FALLBACK_HOUR = 7;
const CHURCH_URL_FALLBACK = 'https://elancla.uy';
const PRIVACY_URL = 'https://elancla.uy/privacidad';

const settingsScreenStyles = StyleSheet.create({
  section: { gap: 10 },
});

/** Settings, opened from the sliders of every tab: account, reminder, information and the way in to account and privacy. */
export function SettingsScreen(): React.JSX.Element {
  const { locale, messages } = useMessages();
  const router = useRouter();
  const { state } = useChallengeContent();
  const { participant, settings } = messages;
  const challenge = state.status === 'ready' ? state.challenge : null;
  const churchUrl = challenge?.church.url || CHURCH_URL_FALLBACK;
  const open = (url: string) => () => void Linking.openURL(url);
  const links = [
    {
      label: settings.howPoints,
      icon: 'info' as const,
      onPress: () => Alert.alert(settings.howPoints, participant.rankingText),
    },
    ...(challenge?.siteUrl
      ? [
          {
            label: settings.about,
            icon: 'sun' as const,
            onPress: open(challenge.siteUrl),
          },
        ]
      : []),
    {
      label: settings.churchVisit,
      icon: 'pin' as const,
      onPress: open(churchUrl),
    },
    {
      label: settings.privacy,
      icon: 'shield' as const,
      onPress: open(PRIVACY_URL),
    },
  ];

  return (
    <Screen gap={24}>
      <BackHeader title={messages.nav.settings} />
      <View style={settingsScreenStyles.section}>
        <SectionLabel>{settings.account}</SectionLabel>
        <AccountCard locale={locale} messages={messages}>
          <ShowNameSwitch messages={participant} />
        </AccountCard>
      </View>
      <ChurchCard messages={messages} />
      {challenge?.edition ? (
        <View style={settingsScreenStyles.section}>
          <SectionLabel>{participant.remindersTitle}</SectionLabel>
          <RemindersCard
            defaultHour={
              challenge.edition.reminderDefaultHour ?? REMINDER_FALLBACK_HOUR
            }
            messages={messages}
          />
        </View>
      ) : null}
      <View style={settingsScreenStyles.section}>
        <SectionLabel>{settings.info}</SectionLabel>
        <InfoLinks
          footer={interpolate(settings.version, {
            version: Constants.expoConfig?.version ?? '',
          })}
          links={links}
        />
      </View>
      <View style={settingsScreenStyles.section}>
        <SectionLabel>{settings.yourData}</SectionLabel>
        <InfoLinks
          links={[
            {
              label: settings.accountPrivacy,
              icon: 'shield',
              onPress: () => router.push('/cuenta-y-privacidad'),
            },
          ]}
        />
      </View>
    </Screen>
  );
}
