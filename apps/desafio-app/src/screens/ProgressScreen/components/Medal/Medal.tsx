import type { AchievementId } from '@ancla/contracts/challenges/challengeAchievements';
import type { ChallengeIconName } from '@ancla/site-ui/challengeIcons';
import { StyleSheet, View } from 'react-native';
import { Icon } from '../../../../components/Icon';
import { challengeColors } from '../../../../theme';

/** The icon and color of each kind of achievement, as the design draws them. */
export function achievementLook(id: AchievementId): {
  icon: ChallengeIconName;
  color: string;
} {
  if (id === 'first-reading')
    return { icon: 'book', color: challengeColors.sky };
  if (id === 'first-quiz') return { icon: 'quiz', color: challengeColors.sun };
  if (id === 'challenge-complete')
    return { icon: 'star', color: challengeColors.sun };
  if (id === 'constancy')
    return { icon: 'shield', color: challengeColors.ember };
  return id.startsWith('streak')
    ? { icon: 'flame', color: challengeColors.ember }
    : { icon: 'calendarCheck', color: challengeColors.sky };
}

interface MedalProps {
  id: AchievementId;
}

const MEDAL = 64;

const medalStyles = StyleSheet.create({
  medal: {
    width: MEDAL,
    height: MEDAL,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: MEDAL / 2,
    borderWidth: 3,
    borderColor: challengeColors.ink,
    boxShadow: '0 4px 0 rgba(31,42,48,0.18)',
  },
});

/** An earned achievement's medal: its color, an ink ring and its icon. */
export function Medal({ id }: MedalProps): React.JSX.Element {
  const { icon, color } = achievementLook(id);
  return (
    <View style={[medalStyles.medal, { backgroundColor: color }]}>
      <Icon name={icon} size={28} strokeWidth={2.2} />
    </View>
  );
}
