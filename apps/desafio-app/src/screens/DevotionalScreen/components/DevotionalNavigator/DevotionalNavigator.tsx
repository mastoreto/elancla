import type { PublicDevotionalDto } from '@ancla/contracts';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { challengeColors } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';

interface DevotionalNavigatorProps {
  previous: PublicDevotionalDto['previous'];
  next: PublicDevotionalDto['next'];
  messages: { previous: string; next: string; day: string };
}

const devotionalNavigatorStyles = StyleSheet.create({
  container: { flexDirection: 'row', gap: 12 },
  item: { flex: 1, gap: 2, paddingVertical: 8 },
  right: { alignItems: 'flex-end' },
  label: {
    color: challengeColors.bark,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  title: { color: challengeColors.ink, fontSize: 15, fontWeight: '700' },
});

/** Back and forth between the published days. */
export function DevotionalNavigator({
  previous,
  next,
  messages,
}: DevotionalNavigatorProps): React.JSX.Element {
  const router = useRouter();
  const item = (
    target: NonNullable<DevotionalNavigatorProps['next']>,
    label: string,
    arrow: string,
    alignRight: boolean
  ) => (
    <Pressable
      accessibilityRole="link"
      key={target.slug}
      // Replace, so walking through the days does not pile up screens to go back through.
      onPress={() => router.replace(`/dia/${target.slug}`)}
      style={[
        devotionalNavigatorStyles.item,
        alignRight && devotionalNavigatorStyles.right,
      ]}
    >
      <Text style={devotionalNavigatorStyles.label}>{label}</Text>
      <Text style={devotionalNavigatorStyles.title}>
        {arrow === '←'
          ? `← ${interpolate(messages.day, { day: target.day })}`
          : `${interpolate(messages.day, { day: target.day })} →`}
      </Text>
    </Pressable>
  );
  return (
    <View style={devotionalNavigatorStyles.container}>
      {previous ? (
        item(previous, messages.previous, '←', false)
      ) : (
        <View style={devotionalNavigatorStyles.item} />
      )}
      {next ? (
        item(next, messages.next, '→', true)
      ) : (
        <View style={devotionalNavigatorStyles.item} />
      )}
    </View>
  );
}
