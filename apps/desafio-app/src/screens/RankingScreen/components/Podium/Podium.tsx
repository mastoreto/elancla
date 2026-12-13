import { StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

interface PodiumEntry {
  position: number;
  name: string;
  points: string;
}

interface PodiumProps {
  /** The first three, best first. */
  entries: PodiumEntry[];
}

// Second, first, third: the leader stands in the middle and tallest.
const ORDER = [1, 0, 2];
const LOOK = {
  1: {
    avatar: 64,
    initial: 24,
    block: 104,
    number: 40,
    color: challengeColors.sun,
    blockColor: 'rgba(255,250,240,0.75)',
  },
  2: {
    avatar: 52,
    initial: 20,
    block: 76,
    number: 30,
    color: challengeColors.paper,
    blockColor: 'rgba(255,250,240,0.5)',
  },
  3: {
    avatar: 52,
    initial: 20,
    block: 60,
    number: 30,
    color: challengeColors.ember,
    blockColor: 'rgba(255,250,240,0.5)',
  },
} as const;

const podiumStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 8,
  },
  place: { flex: 1, alignItems: 'center', gap: 6 },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: challengeColors.ink,
  },
  initial: { ...font.extrabold, color: challengeColors.ink },
  name: {
    ...font.extrabold,
    color: challengeColors.ink,
    fontSize: 14,
    lineHeight: 17,
    textAlign: 'center',
  },
  points: {
    borderRadius: 999,
    backgroundColor: challengeColors.paper,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pointsText: { ...font.extrabold, color: challengeColors.ink, fontSize: 12 },
  block: {
    alignSelf: 'stretch',
    alignItems: 'center',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingTop: 10,
  },
  number: { ...font.display, color: challengeColors.ink },
});

/** The three best of the period on their steps, at the bottom of the sky header. */
export function Podium({ entries }: PodiumProps): React.JSX.Element {
  return (
    <View style={podiumStyles.container}>
      {ORDER.map((rank) => {
        const entry = entries[rank];
        if (!entry) return <View key={rank} style={podiumStyles.place} />;
        const look = LOOK[(rank + 1) as 1 | 2 | 3];
        return (
          <View
            accessibilityLabel={`${entry.position}. ${entry.name}, ${entry.points}`}
            accessible
            key={rank}
            style={podiumStyles.place}
          >
            <View
              style={[
                podiumStyles.avatar,
                {
                  width: look.avatar,
                  height: look.avatar,
                  borderRadius: look.avatar / 2,
                  backgroundColor: look.color,
                },
              ]}
            >
              <Text style={[podiumStyles.initial, { fontSize: look.initial }]}>
                {entry.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text numberOfLines={2} style={podiumStyles.name}>
              {entry.name}
            </Text>
            <View style={podiumStyles.points}>
              <Text style={podiumStyles.pointsText}>{entry.points}</Text>
            </View>
            <View
              style={[
                podiumStyles.block,
                { height: look.block, backgroundColor: look.blockColor },
              ]}
            >
              <Text
                style={[
                  podiumStyles.number,
                  { fontSize: look.number, lineHeight: look.number + 4 },
                ]}
              >
                {entry.position}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
