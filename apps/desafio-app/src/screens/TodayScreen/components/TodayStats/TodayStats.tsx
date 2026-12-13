import { CHALLENGE_ICONS } from '@ancla/site-ui/challengeIcons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Icon } from '../../../../components/Icon';
import { challengeColors, font, shadows } from '../../../../theme';

interface TodayStatsProps {
  streak: { value: string; label: string };
  points: { value: string; label: string };
  position: { value: string; label: string };
}

const todayStatsStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginTop: -52,
    marginHorizontal: 0,
    borderRadius: 24,
    backgroundColor: challengeColors.paper,
    paddingHorizontal: 8,
    paddingVertical: 16,
    ...shadows.lifted,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  middle: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(31,42,48,0.12)',
  },
  value: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 22,
    lineHeight: 26,
  },
  label: { ...font.semibold, color: challengeColors.bark, fontSize: 12 },
});

/** The coin of the points: a sun disc with an ink stroke and its mark. */
function CoinIcon(): React.JSX.Element {
  return (
    <Svg height={22} viewBox="0 0 24 24" width={22}>
      <Path
        d={CHALLENGE_ICONS.coin}
        fill={challengeColors.sun}
        stroke={challengeColors.ink}
        strokeWidth={1.5}
      />
      <Path
        d={CHALLENGE_ICONS.coinMark}
        fill="none"
        stroke={challengeColors.ink}
        strokeWidth={1.5}
      />
    </Svg>
  );
}

/** Streak, points and ranking place on the card that overlaps the sky header. */
export function TodayStats({
  streak,
  points,
  position,
}: TodayStatsProps): React.JSX.Element {
  const router = useRouter();
  const stat = (
    icon: ReactNode,
    data: { value: string; label: string },
    target: '/progreso' | '/ranking',
    middle = false
  ) => (
    <Pressable
      accessibilityLabel={`${data.value} ${data.label}`}
      accessibilityRole="link"
      onPress={() => router.navigate(target)}
      style={[todayStatsStyles.stat, middle && todayStatsStyles.middle]}
    >
      {icon}
      <Text style={todayStatsStyles.value}>{data.value}</Text>
      <Text style={todayStatsStyles.label}>{data.label}</Text>
    </Pressable>
  );
  return (
    <View style={todayStatsStyles.container}>
      {stat(
        <Icon
          color="transparent"
          fill={challengeColors.ember}
          name="flame"
          strokeWidth={0}
        />,
        streak,
        '/progreso'
      )}
      {stat(<CoinIcon />, points, '/progreso', true)}
      {stat(<Icon name="trophy" />, position, '/ranking')}
    </View>
  );
}
