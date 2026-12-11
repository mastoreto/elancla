import type { PublicChallengeEditionDto } from '@ancla/contracts';
import {
  Image,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Wordmark } from '../../../../components/Wordmark';
import { apiBaseUrl } from '../../../../config';
import type { AppMessages, Locale } from '../../../../i18n';
import { challengeColors, radii } from '../../../../theme';
import { resolveMediaUrl } from '../../../../utils/resolveMediaUrl';
import { ReadingCard } from '../ReadingCard';

const defaultCover = require('../../../../../assets/images/pool-960.webp');
const COVER_RATIO = 4 / 3;
const SCREEN_GUTTER = 40;

interface EditionHeroProps {
  edition: PublicChallengeEditionDto;
  locale: Locale;
  messages: Pick<
    AppMessages,
    'wordmarkTop' | 'wordmarkBottom' | 'readings' | 'coverAlt'
  >;
}

const editionHeroStyles = StyleSheet.create({
  container: { gap: 20 },
  title: { color: challengeColors.ink, fontSize: 22, fontWeight: '700' },
  subtitle: { color: challengeColors.bark, fontSize: 17 },
  description: { color: challengeColors.ink, fontSize: 16, lineHeight: 24 },
  cover: { borderRadius: radii.card },
  readings: { gap: 12 },
});

/** The edition's wordmark, title, cover and the readings of its period. */
export function EditionHero({
  edition,
  locale,
  messages,
}: EditionHeroProps): React.JSX.Element {
  const { width } = useWindowDimensions();
  const coverWidth = width - SCREEN_GUTTER;
  // The widest variant: the phone shows it full width.
  const variant = edition.cover?.image.at(-1);
  const source = variant
    ? { uri: resolveMediaUrl(variant.url, apiBaseUrl) }
    : defaultCover;
  return (
    <View style={editionHeroStyles.container}>
      <Wordmark bottom={messages.wordmarkBottom} top={messages.wordmarkTop} />
      <Text style={editionHeroStyles.title}>{edition.title}</Text>
      {edition.subtitle ? (
        <Text style={editionHeroStyles.subtitle}>{edition.subtitle}</Text>
      ) : null}
      {edition.description ? (
        <Text style={editionHeroStyles.description}>{edition.description}</Text>
      ) : null}
      <Image
        accessibilityLabel={edition.cover?.alt ?? messages.coverAlt}
        resizeMode="cover"
        source={source}
        style={[
          editionHeroStyles.cover,
          { width: coverWidth, height: coverWidth / COVER_RATIO },
        ]}
      />
      {edition.readings.length > 0 ? (
        <View
          accessibilityLabel={messages.readings}
          style={editionHeroStyles.readings}
        >
          {edition.readings.map((reading) => (
            <ReadingCard
              key={`${reading.startsOn}-${reading.endsOn}`}
              locale={locale}
              reading={reading}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
