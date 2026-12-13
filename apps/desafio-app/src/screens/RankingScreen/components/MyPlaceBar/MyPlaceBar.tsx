import { StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

interface MyPlaceBarProps {
  position: number;
  you: string;
  note: string;
  points: string;
}

const myPlaceBarStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 12,
    marginBottom: 10,
    borderRadius: 22,
    backgroundColor: challengeColors.sun,
    paddingHorizontal: 14,
    paddingVertical: 10,
    boxShadow: '0 8px 20px rgba(31,42,48,0.18)',
  },
  position: {
    ...font.extrabold,
    width: 28,
    color: challengeColors.ink,
    fontSize: 15,
    textAlign: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: challengeColors.paper,
  },
  initial: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  text: { flex: 1 },
  you: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  note: { ...font.bold, color: challengeColors.ink, fontSize: 12 },
  points: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
});

/** The participant's place, pinned over the tab bar: always in sight. */
export function MyPlaceBar({
  position,
  you,
  note,
  points,
}: MyPlaceBarProps): React.JSX.Element {
  return (
    <View
      accessibilityLiveRegion="polite"
      accessible
      style={myPlaceBarStyles.container}
    >
      <Text style={myPlaceBarStyles.position}>{position}</Text>
      <View style={myPlaceBarStyles.avatar}>
        <Text style={myPlaceBarStyles.initial}>
          {you.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={myPlaceBarStyles.text}>
        <Text style={myPlaceBarStyles.you}>{you}</Text>
        <Text style={myPlaceBarStyles.note}>{note}</Text>
      </View>
      <Text style={myPlaceBarStyles.points}>{points}</Text>
    </View>
  );
}
