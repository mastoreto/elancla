import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundButton } from '../../../../components/ui';
import { challengeColors, font } from '../../../../theme';

interface ReadingTopBarProps {
  title: string;
  /** 0 to 1: how far the reader scrolled. */
  progress: number;
  labels: { back: string; textSize: string };
  onTextSize: () => void;
}

const readingTopBarStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    backgroundColor: challengeColors.paper,
    boxShadow: '0 1px 0 rgba(31,42,48,0.08)',
  },
  row: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 14 },
  size: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeText: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  track: { height: 4, backgroundColor: challengeColors.line },
  fill: { height: '100%', backgroundColor: challengeColors.sky },
});

/** Height the article leaves free under the bar (without the status bar). */
export const READING_TOP_BAR_HEIGHT = 64;

/** The reading's sticky bar: back, the day and the minutes left, text size, and the progress line. */
export function ReadingTopBar({
  title,
  progress,
  labels,
  onTextSize,
}: ReadingTopBarProps): React.JSX.Element {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  return (
    <View style={[readingTopBarStyles.container, { paddingTop: top }]}>
      <View style={readingTopBarStyles.row}>
        <RoundButton
          icon="chevronLeft"
          label={labels.back}
          onPress={() =>
            router.canGoBack() ? router.back() : router.navigate('/')
          }
        />
        <Text style={readingTopBarStyles.title}>{title}</Text>
        <Pressable
          accessibilityLabel={labels.textSize}
          accessibilityRole="button"
          onPress={onTextSize}
          style={readingTopBarStyles.size}
        >
          <Text style={readingTopBarStyles.sizeText}>Aa</Text>
        </Pressable>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: Math.round(progress * 100),
        }}
        style={readingTopBarStyles.track}
      >
        <View
          style={[
            readingTopBarStyles.fill,
            { width: `${Math.min(progress, 1) * 100}%` },
          ]}
        />
      </View>
    </View>
  );
}
