import { Pressable, StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

interface ChapterNavProps {
  previous: { label: string; onPress: () => void } | null;
  next: { label: string; onPress: () => void } | null;
  labels: { previous: string; next: string };
}

const chapterNavStyles = StyleSheet.create({
  container: { flexDirection: 'row', gap: 10, marginTop: 12 },
  item: {
    flex: 1,
    gap: 2,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  previous: { borderWidth: 1.5, borderColor: 'rgba(31,42,48,0.16)' },
  next: { alignItems: 'flex-end', backgroundColor: challengeColors.ink },
  label: { ...font.bold, color: challengeColors.bark, fontSize: 12 },
  nextLabel: { color: 'rgba(255,250,240,0.75)' },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  nextTitle: { color: challengeColors.paper },
  spacer: { flex: 1 },
});

/** The chapters before and after: an outlined card and a dark one, as in the design. */
export function ChapterNav({
  previous,
  next,
  labels,
}: ChapterNavProps): React.JSX.Element {
  return (
    <View style={chapterNavStyles.container}>
      {previous ? (
        <Pressable
          accessibilityRole="link"
          onPress={previous.onPress}
          style={[chapterNavStyles.item, chapterNavStyles.previous]}
        >
          <Text style={chapterNavStyles.label}>{labels.previous}</Text>
          <Text style={chapterNavStyles.title}>{previous.label}</Text>
        </Pressable>
      ) : (
        <View style={chapterNavStyles.spacer} />
      )}
      {next ? (
        <Pressable
          accessibilityRole="link"
          onPress={next.onPress}
          style={[chapterNavStyles.item, chapterNavStyles.next]}
        >
          <Text style={[chapterNavStyles.label, chapterNavStyles.nextLabel]}>
            {labels.next}
          </Text>
          <Text style={[chapterNavStyles.title, chapterNavStyles.nextTitle]}>
            {next.label}
          </Text>
        </Pressable>
      ) : (
        <View style={chapterNavStyles.spacer} />
      )}
    </View>
  );
}
