import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

interface Neighbor {
  slug: string;
  title: string;
}

interface DayNavProps {
  previous: Neighbor | null;
  next: Neighbor | null;
  labels: { previous: string; next: string; nextSoon: string };
}

const dayNavStyles = StyleSheet.create({
  container: { flexDirection: 'row', gap: 10, marginHorizontal: -8 },
  item: {
    flex: 1,
    gap: 2,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(31,42,48,0.16)',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  spacer: { flex: 1 },
  soon: { borderStyle: 'dashed' },
  right: { alignItems: 'flex-end' },
  label: { ...font.bold, color: challengeColors.bark, fontSize: 12 },
  title: { ...font.bold, color: challengeColors.ink, fontSize: 15 },
  titleSoon: { color: challengeColors.bark },
});

/** The previous and next days; the next one waits dashed until it is out. */
export function DayNav({
  previous,
  next,
  labels,
}: DayNavProps): React.JSX.Element {
  const router = useRouter();
  // Replace, so walking through the days does not pile up screens to go back through.
  const go = (slug: string) => router.replace(`/dia/${slug}`);
  return (
    <View style={dayNavStyles.container}>
      {previous ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => go(previous.slug)}
          style={dayNavStyles.item}
        >
          <Text style={dayNavStyles.label}>{labels.previous}</Text>
          <Text numberOfLines={2} style={dayNavStyles.title}>
            {previous.title}
          </Text>
        </Pressable>
      ) : (
        <View style={dayNavStyles.spacer} />
      )}
      {next ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => go(next.slug)}
          style={[dayNavStyles.item, dayNavStyles.right]}
        >
          <Text style={dayNavStyles.label}>{labels.next}</Text>
          <Text numberOfLines={2} style={dayNavStyles.title}>
            {next.title}
          </Text>
        </Pressable>
      ) : (
        <View
          style={[dayNavStyles.item, dayNavStyles.soon, dayNavStyles.right]}
        >
          <Text style={dayNavStyles.label}>{labels.next}</Text>
          <Text style={[dayNavStyles.title, dayNavStyles.titleSoon]}>
            {labels.nextSoon}
          </Text>
        </View>
      )}
    </View>
  );
}
