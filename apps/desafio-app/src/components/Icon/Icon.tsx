import {
  CHALLENGE_ICONS,
  type ChallengeIconName,
} from '@ancla/site-ui/challengeIcons';
import Svg, { Path } from 'react-native-svg';
import { challengeColors } from '../../theme';

interface IconProps {
  name: ChallengeIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  /** Fills the shape (the flame of the streak, the coin of the points). */
  fill?: string;
}

const DEFAULT_SIZE = 22;
const DEFAULT_STROKE = 2;

/** One of the challenge's icons, the same 24×24 paths the site draws (decorative: no label). */
export function Icon({
  name,
  size = DEFAULT_SIZE,
  color = challengeColors.ink,
  strokeWidth = DEFAULT_STROKE,
  fill = 'none',
}: IconProps): React.JSX.Element {
  return (
    <Svg accessible={false} height={size} viewBox="0 0 24 24" width={size}>
      <Path
        d={CHALLENGE_ICONS[name]}
        fill={fill}
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={strokeWidth}
      />
    </Svg>
  );
}
