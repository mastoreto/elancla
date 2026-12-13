import {
  Image,
  Linking,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Button } from '../../../../components/ui';
import { Wordmark } from '../../../../components/Wordmark';
import { challengeColors, font } from '../../../../theme';

const poolPhoto = require('../../../../../assets/images/pool-960.webp');
const POOL_PHOTO_RATIO = 3 / 2;
const SCREEN_GUTTER = 32;

interface ComingSoonProps {
  churchUrl: string;
  messages: {
    wordmarkTop: string;
    wordmarkBottom: string;
    comingSoonTitle: string;
    comingSoonText: string;
    visitChurch: string;
    photoAlt: string;
  };
}

const comingSoonStyles = StyleSheet.create({
  container: { gap: 20 },
  photo: { borderRadius: 28 },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 22 },
  text: {
    ...font.regular,
    color: challengeColors.ink,
    fontSize: 17,
    lineHeight: 26,
  },
});

/** Shown while the church has no active edition. */
export function ComingSoon({
  churchUrl,
  messages,
}: ComingSoonProps): React.JSX.Element {
  const { width } = useWindowDimensions();
  const photoWidth = width - SCREEN_GUTTER;
  return (
    <View style={comingSoonStyles.container}>
      <Image
        accessibilityLabel={messages.photoAlt}
        resizeMode="cover"
        source={poolPhoto}
        style={[
          comingSoonStyles.photo,
          { width: photoWidth, height: photoWidth / POOL_PHOTO_RATIO },
        ]}
      />
      <Wordmark bottom={messages.wordmarkBottom} top={messages.wordmarkTop} />
      <Text style={comingSoonStyles.title}>{messages.comingSoonTitle}</Text>
      <Text style={comingSoonStyles.text}>{messages.comingSoonText}</Text>
      <Button
        accessibilityRole="link"
        label={messages.visitChurch}
        onPress={() => void Linking.openURL(churchUrl)}
      />
    </View>
  );
}
