import { StyleSheet, Text, View } from 'react-native';
import Svg, { Text as SvgText } from 'react-native-svg';
import { challengeColors, font } from '../../theme';

interface WordmarkProps {
  top: string;
  bottom: string;
  /** `small` in the header of "Today", `large` on the "coming soon" page. */
  size?: 'large' | 'small';
  /** `paper` on dark headers (an edition that ended). */
  tone?: 'ink' | 'paper';
}

// The outlined top line needs a stroked text, which only SVG draws.
const SIZES = {
  small: { top: 18, bottom: 34, stroke: 1.5, width: 160 },
  large: { top: 44, bottom: 72, stroke: 2, width: 320 },
} as const;
const LINE_HEIGHT = 0.9;

const wordmarkStyles = StyleSheet.create({
  bottom: { ...font.display, color: challengeColors.ink },
});

/** "desafío de verano" (D-61): the outlined top line over the solid bottom one, in Woodland. */
export function Wordmark({
  top,
  bottom,
  size = 'large',
  tone = 'ink',
}: WordmarkProps): React.JSX.Element {
  const metrics = SIZES[size];
  const color = challengeColors[tone];
  const topHeight = metrics.top * 1.15;
  return (
    <View
      accessibilityLabel={`${top} ${bottom}`}
      accessibilityRole="header"
      accessible
    >
      <Svg height={topHeight} width={metrics.width}>
        <SvgText
          fill="transparent"
          fontFamily="Woodland"
          fontSize={metrics.top}
          stroke={color}
          strokeWidth={metrics.stroke}
          x={metrics.stroke}
          y={metrics.top * 0.92}
        >
          {top}
        </SvgText>
      </Svg>
      <Text
        style={[
          wordmarkStyles.bottom,
          {
            color,
            fontSize: metrics.bottom,
            lineHeight: metrics.bottom * LINE_HEIGHT + 4,
          },
        ]}
      >
        {bottom}
      </Text>
    </View>
  );
}
