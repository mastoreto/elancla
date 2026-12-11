import { StatusBar } from 'expo-status-bar';
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { getTeaserMessages } from '../../i18n';
import { challengeColors } from '../../theme';

const CHALLENGE_SITE_URL = 'https://desafio.elancla.uy';
const poolPhoto = require('../../../assets/images/pool-960.webp');
const POOL_PHOTO_RATIO = 3 / 2;
const CONTENT_BOTTOM_SPACE = 32;

// ponytail: system bold until PP Woodland has an app license (the current one covers the web only).
const comingSoonStyles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: challengeColors.paper },
  photo: {
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  content: { gap: 20, paddingHorizontal: 24, paddingTop: 32 },
  wordmarkTop: {
    color: challengeColors.ember,
    fontSize: 44,
    fontWeight: '800',
    lineHeight: 44,
  },
  wordmarkBottom: {
    color: challengeColors.sky,
    fontSize: 64,
    fontWeight: '800',
    lineHeight: 64,
  },
  soon: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: challengeColors.sun,
    paddingHorizontal: 14,
    paddingVertical: 6,
    color: challengeColors.ink,
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  description: { color: challengeColors.ink, fontSize: 17, lineHeight: 26 },
  button: {
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: challengeColors.ink,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  buttonPressed: { backgroundColor: challengeColors.bark },
  buttonLabel: {
    color: challengeColors.paper,
    fontSize: 16,
    fontWeight: '700',
  },
});

export function ComingSoon(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <ComingSoonContent />
    </SafeAreaProvider>
  );
}

function ComingSoonContent(): React.JSX.Element {
  const messages = getTeaserMessages();
  const { width } = useWindowDimensions();
  // Android draws edge to edge: the photo runs under the status bar, the content clears the nav bar.
  const { bottom } = useSafeAreaInsets();

  return (
    <ScrollView
      contentContainerStyle={[
        comingSoonStyles.container,
        { paddingBottom: bottom + CONTENT_BOTTOM_SPACE },
      ]}
    >
      <StatusBar style="light" />
      <Image
        source={poolPhoto}
        style={[
          comingSoonStyles.photo,
          { width, height: width / POOL_PHOTO_RATIO },
        ]}
        resizeMode="cover"
        accessibilityLabel={messages.photoAlt}
      />
      <View style={comingSoonStyles.content}>
        <Text style={comingSoonStyles.soon}>{messages.soon}</Text>
        <View accessible accessibilityRole="header">
          <Text style={comingSoonStyles.wordmarkTop}>
            {messages.wordmarkTop}
          </Text>
          <Text style={comingSoonStyles.wordmarkBottom}>
            {messages.wordmarkBottom}
          </Text>
        </View>
        <Text style={comingSoonStyles.description}>{messages.description}</Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(CHALLENGE_SITE_URL)}
          style={({ pressed }) => [
            comingSoonStyles.button,
            pressed && comingSoonStyles.buttonPressed,
          ]}
        >
          <Text style={comingSoonStyles.buttonLabel}>{messages.visitSite}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
