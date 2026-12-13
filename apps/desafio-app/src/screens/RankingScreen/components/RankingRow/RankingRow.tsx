import { StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

interface RankingRowProps {
  position: number;
  name: string;
  points: string;
  /** The participant's own row. */
  isMe: boolean;
  /** Cycles the avatar tint down the list. */
  index: number;
}

const TINTS = [
  challengeColors.skyTint,
  challengeColors.sunTint,
  challengeColors.emberTint,
];

const rankingRowStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    backgroundColor: challengeColors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  me: {
    borderWidth: 2,
    borderColor: challengeColors.ink,
    backgroundColor: challengeColors.sunTint,
  },
  position: {
    ...font.extrabold,
    width: 28,
    color: challengeColors.bark,
    fontSize: 15,
    textAlign: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  initial: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  name: { ...font.bold, flex: 1, color: challengeColors.ink, fontSize: 16 },
  points: {
    ...font.extrabold,
    color: challengeColors.ink,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
});

/** A place of the ranking after the podium. */
export function RankingRow({
  position,
  name,
  points,
  isMe,
  index,
}: RankingRowProps): React.JSX.Element {
  return (
    <View style={[rankingRowStyles.container, isMe && rankingRowStyles.me]}>
      <Text style={rankingRowStyles.position}>{position}</Text>
      <View
        style={[
          rankingRowStyles.avatar,
          { backgroundColor: TINTS[index % TINTS.length] },
        ]}
      >
        <Text style={rankingRowStyles.initial}>
          {name.charAt(0).toUpperCase()}
        </Text>
      </View>
      <Text numberOfLines={1} style={rankingRowStyles.name}>
        {name}
      </Text>
      <Text style={rankingRowStyles.points}>{points}</Text>
    </View>
  );
}
