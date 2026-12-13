import { QUIZ_RESULT_BADGE } from '@ancla/site-ui/challengeIcons';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { Icon } from '../../../../components/Icon';
import { Button, RoundButton } from '../../../../components/ui';
import { challengeColors, font, shadows } from '../../../../theme';

export interface QuizReviewItem {
  question: string;
  right: boolean;
  /** The right answer, or "Elegiste «x». Era: «y»". */
  answer: string;
}

interface QuizResultProps {
  title: string;
  heading: string;
  score: string;
  /** Label and points of each line ("Cuestionario respondido +5"); a penalty is negative. */
  lines: { label: string; points: number }[];
  /** The day's points as the server counted them. */
  total: number;
  /** Writes points the way the locale does (halves included: "7,5"). */
  formatPoints: (points: number) => string;
  totalLabel: string;
  reviewTitle: string;
  review: QuizReviewItem[];
  labels: { close: string; ranking: string; done: string };
}

const BADGE = QUIZ_RESULT_BADGE.size;

const quizResultStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: challengeColors.paper },
  header: {
    alignItems: 'center',
    gap: 8,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    backgroundColor: challengeColors.sun,
    paddingHorizontal: 12,
    paddingBottom: 92,
  },
  headerRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  spacer: { width: 44 },
  heading: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 34,
    lineHeight: 38,
  },
  score: { ...font.bold, color: challengeColors.ink, fontSize: 16 },
  main: { gap: 16, marginTop: -64, paddingHorizontal: 16 },
  points: {
    gap: 10,
    borderRadius: 28,
    backgroundColor: challengeColors.surface,
    padding: 20,
    ...shadows.float,
  },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  lineLabel: { ...font.semibold, color: challengeColors.ink, fontSize: 15 },
  lineValue: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  divider: { height: 1, backgroundColor: 'rgba(31,42,48,0.1)' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  totalLabel: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  totalValue: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 30,
    lineHeight: 34,
  },
  reviewTitle: {
    ...font.extrabold,
    color: challengeColors.ink,
    fontSize: 18,
    marginTop: 4,
  },
  review: { gap: 8 },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 20,
    backgroundColor: challengeColors.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dot: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  itemText: { flex: 1, gap: 3 },
  question: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 15,
    lineHeight: 20,
  },
  answer: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 13,
    lineHeight: 18,
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  action: { flex: 1 },
});

/** The burst of the result: ember rays around a paper disc with a check. */
function ResultBadge(): React.JSX.Element {
  return (
    <Svg height={BADGE} viewBox={`0 0 ${BADGE} ${BADGE}`} width={BADGE}>
      <Path
        d={QUIZ_RESULT_BADGE.rays}
        stroke={challengeColors.ember}
        strokeLinecap="round"
        strokeWidth={5}
      />
      <Circle
        cx={56}
        cy={56}
        fill={challengeColors.paper}
        r={30}
        stroke={challengeColors.ink}
        strokeWidth={3}
      />
      <Path
        d={QUIZ_RESULT_BADGE.check}
        fill="none"
        stroke={challengeColors.ink}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={5}
      />
    </Svg>
  );
}

/** How the quiz went: the burst, the points of the day and every answer. */
export function QuizResult({
  title,
  heading,
  score,
  lines,
  total,
  formatPoints,
  totalLabel,
  reviewTitle,
  review,
  labels,
}: QuizResultProps): React.JSX.Element {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const signed = (points: number): string =>
    `${points < 0 ? '−' : '+'}${formatPoints(Math.abs(points))}`;
  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: bottom + 32 }}
      style={quizResultStyles.container}
    >
      <View style={[quizResultStyles.header, { paddingTop: top + 12 }]}>
        <View style={quizResultStyles.headerRow}>
          <RoundButton
            icon="close"
            iconSize={20}
            label={labels.close}
            onPress={() => router.navigate('/')}
            strokeWidth={2.6}
            tone="onColor"
          />
          <Text style={quizResultStyles.headerTitle}>{title}</Text>
          <View style={quizResultStyles.spacer} />
        </View>
        <ResultBadge />
        <Text accessibilityRole="header" style={quizResultStyles.heading}>
          {heading}
        </Text>
        <Text accessibilityLiveRegion="polite" style={quizResultStyles.score}>
          {score}
        </Text>
      </View>
      <View style={quizResultStyles.main}>
        <View style={quizResultStyles.points}>
          {lines.map((line) => (
            <View key={line.label} style={quizResultStyles.line}>
              <Text style={quizResultStyles.lineLabel}>{line.label}</Text>
              <Text style={quizResultStyles.lineValue}>
                {signed(line.points)}
              </Text>
            </View>
          ))}
          <View style={quizResultStyles.divider} />
          <View style={quizResultStyles.totalRow}>
            <Text style={quizResultStyles.totalLabel}>{totalLabel}</Text>
            <Text style={quizResultStyles.totalValue}>{signed(total)}</Text>
          </View>
        </View>
        <Text accessibilityRole="header" style={quizResultStyles.reviewTitle}>
          {reviewTitle}
        </Text>
        <View style={quizResultStyles.review}>
          {review.map((item) => (
            <View key={item.question} style={quizResultStyles.item}>
              <View
                style={[
                  quizResultStyles.dot,
                  {
                    backgroundColor: item.right
                      ? challengeColors.sky
                      : challengeColors.ember,
                  },
                ]}
              >
                <Icon
                  name={item.right ? 'check' : 'close'}
                  size={16}
                  strokeWidth={3}
                />
              </View>
              <View style={quizResultStyles.itemText}>
                <Text style={quizResultStyles.question}>{item.question}</Text>
                <Text style={quizResultStyles.answer}>{item.answer}</Text>
              </View>
            </View>
          ))}
        </View>
        <View style={quizResultStyles.actions}>
          <View style={quizResultStyles.action}>
            <Button
              label={labels.ranking}
              onPress={() => router.navigate('/ranking')}
              variant="outline"
            />
          </View>
          <View style={quizResultStyles.action}>
            <Button label={labels.done} onPress={() => router.navigate('/')} />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
