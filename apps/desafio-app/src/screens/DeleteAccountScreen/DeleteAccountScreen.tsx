import { Linking, StyleSheet, Text, View } from 'react-native';
import { BackHeader, Button, Screen } from '../../components/ui';
import { useMessages } from '../../hooks';
import { challengeColors, font } from '../../theme';

// Where people write to exercise their data rights (Ley 18.331), as the privacy policy says.
const CONTACT_EMAIL = 'contacto@elancla.uy';
const PRIVACY_URL = 'https://elancla.uy/privacidad';

const deleteAccountStyles = StyleSheet.create({
  block: { gap: 10 },
  heading: { ...font.extrabold, color: challengeColors.ink, fontSize: 20 },
  text: {
    ...font.regular,
    color: challengeColors.ink,
    fontSize: 16,
    lineHeight: 24,
  },
  step: { flexDirection: 'row', gap: 8 },
  stepNumber: { ...font.extrabold, color: challengeColors.bark, fontSize: 16 },
  stepText: {
    ...font.regular,
    flex: 1,
    color: challengeColors.ink,
    fontSize: 16,
    lineHeight: 24,
  },
});

/** How to ask for the account and all its data to be erased (a store requirement). */
export function DeleteAccountScreen(): React.JSX.Element {
  const { messages } = useMessages();
  const text = messages.deleteAccount;
  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(text.emailSubject)}`;
  return (
    <Screen>
      <BackHeader title={text.title} />
      <Text style={deleteAccountStyles.text}>{text.intro}</Text>
      <View style={deleteAccountStyles.block}>
        <Text accessibilityRole="header" style={deleteAccountStyles.heading}>
          {text.howTitle}
        </Text>
        {text.steps.map((step, index) => (
          <View key={step} style={deleteAccountStyles.step}>
            <Text style={deleteAccountStyles.stepNumber}>{index + 1}.</Text>
            <Text style={deleteAccountStyles.stepText}>
              {step.replace('{email}', CONTACT_EMAIL)}
            </Text>
          </View>
        ))}
        <Button
          accessibilityRole="link"
          label={text.emailButton}
          onPress={() => void Linking.openURL(mailto)}
        />
      </View>
      <View style={deleteAccountStyles.block}>
        <Text accessibilityRole="header" style={deleteAccountStyles.heading}>
          {text.deletedTitle}
        </Text>
        <Text style={deleteAccountStyles.text}>{text.deletedText}</Text>
      </View>
      <View style={deleteAccountStyles.block}>
        <Text accessibilityRole="header" style={deleteAccountStyles.heading}>
          {text.anonymousTitle}
        </Text>
        <Text style={deleteAccountStyles.text}>{text.anonymousText}</Text>
      </View>
      <Button
        accessibilityRole="link"
        label={text.privacyLink}
        onPress={() => void Linking.openURL(PRIVACY_URL)}
        variant="outline"
      />
    </Screen>
  );
}
