import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../../../components/Icon';
import { challengeColors, font } from '../../../../theme';

interface PassageCardProps {
  /** The verses of the passage, when they could be loaded. */
  quote: string | null;
  /** The version's notice, shown with its text as the license asks. */
  copyright?: string | null;
  /** "Mateo 11:28 (NBLA)". */
  reference: string;
  book: string;
  chapter: number;
  openLabel: string;
}

const passageCardStyles = StyleSheet.create({
  container: {
    marginHorizontal: -8,
    borderRadius: 28,
    backgroundColor: challengeColors.skyTint,
    paddingHorizontal: 22,
    paddingVertical: 24,
  },
  quote: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 20,
    lineHeight: 29,
  },
  copyright: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 12,
  },
  caption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  captionSpaced: { marginTop: 12 },
  reference: {
    ...font.extrabold,
    flex: 1,
    color: challengeColors.ink,
    fontSize: 14,
  },
  open: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    borderRadius: 999,
    backgroundColor: challengeColors.paper,
    paddingHorizontal: 12,
  },
  openText: { ...font.extrabold, color: challengeColors.ink, fontSize: 13 },
});

/** The day's whole passage in the chosen version, and the way to its chapter in the Bible tab. */
export function PassageCard({
  quote,
  copyright,
  reference,
  book,
  chapter,
  openLabel,
}: PassageCardProps): React.JSX.Element {
  const router = useRouter();
  return (
    <View style={passageCardStyles.container}>
      {quote ? <Text style={passageCardStyles.quote}>“{quote}”</Text> : null}
      {quote && copyright ? (
        <Text style={passageCardStyles.copyright}>{copyright}</Text>
      ) : null}
      <View
        style={[
          passageCardStyles.caption,
          quote ? passageCardStyles.captionSpaced : null,
        ]}
      >
        <Text style={passageCardStyles.reference}>{reference}</Text>
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            router.navigate({
              pathname: '/biblia',
              params: { book, chapter: String(chapter) },
            })
          }
          style={passageCardStyles.open}
        >
          <Text style={passageCardStyles.openText}>{openLabel}</Text>
          <Icon name="chevronRight" size={14} strokeWidth={2.6} />
        </Pressable>
      </View>
    </View>
  );
}
