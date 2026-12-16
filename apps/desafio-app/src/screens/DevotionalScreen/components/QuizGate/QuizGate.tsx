import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../../../components/Icon';
import { Button, RoundButton } from '../../../../components/ui';
import { challengeColors, font, shadows } from '../../../../theme';

interface QuizGateProps {
  /** "Día 14 · ¿Cuánto sabés de Efesios?". */
  context: string;
  /** "5 preguntas", "10 minutos", "Salir resta 7,5 pts". */
  facts: string[];
  labels: {
    close: string;
    title: string;
    warning: string;
    start: string;
    starting: string;
    /** An attempt is already open: coming back to it counts as a leave. */
    resume?: string;
    error?: string;
  };
  /** What this late day is worth (the grace save), above the warning. */
  notice?: React.ReactNode;
  starting: boolean;
  onStart: () => void;
  onClose: () => void;
}

const quizGateStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: challengeColors.paper },
  header: {
    gap: 18,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    backgroundColor: challengeColors.sky,
    paddingHorizontal: 16,
    paddingBottom: 96,
  },
  context: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 15,
    paddingHorizontal: 4,
  },
  main: { gap: 16, marginTop: -76, paddingHorizontal: 16 },
  card: {
    gap: 14,
    borderRadius: 28,
    backgroundColor: challengeColors.surface,
    paddingHorizontal: 22,
    paddingVertical: 24,
    ...shadows.float,
  },
  title: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 30,
    lineHeight: 32,
  },
  warning: {
    ...font.regular,
    color: challengeColors.ink,
    fontSize: 16,
    lineHeight: 24,
  },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: {
    borderRadius: 999,
    backgroundColor: challengeColors.sunTint,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  factText: { ...font.extrabold, color: challengeColors.ink, fontSize: 13 },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    backgroundColor: challengeColors.emberTint,
    padding: 14,
  },
  noteText: {
    ...font.bold,
    flex: 1,
    color: challengeColors.ink,
    fontSize: 14,
    lineHeight: 20,
  },
});

/** The warning before a server-graded quiz (plan 1.14): leaving the screen costs points. */
export function QuizGate({
  context,
  facts,
  labels,
  notice,
  starting,
  onStart,
  onClose,
}: QuizGateProps): React.JSX.Element {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: bottom + 32 }}
      style={quizGateStyles.container}
    >
      <View style={[quizGateStyles.header, { paddingTop: top + 12 }]}>
        <RoundButton
          icon="close"
          iconSize={20}
          label={labels.close}
          onPress={onClose}
          strokeWidth={2.6}
          tone="onColor"
        />
        <Text style={quizGateStyles.context}>{context}</Text>
      </View>
      <View style={quizGateStyles.main}>
        {notice}
        <View style={quizGateStyles.card}>
          <Text
            // Titles wrap whole words: Android would otherwise hyphenate them.
            accessibilityRole="header"
            android_hyphenationFrequency="none"
            style={quizGateStyles.title}
          >
            {labels.title}
          </Text>
          <Text style={quizGateStyles.warning}>{labels.warning}</Text>
          <View style={quizGateStyles.facts}>
            {facts.map((fact) => (
              <View key={fact} style={quizGateStyles.fact}>
                <Text style={quizGateStyles.factText}>{fact}</Text>
              </View>
            ))}
          </View>
        </View>
        {labels.resume || labels.error ? (
          <View accessibilityLiveRegion="polite" style={quizGateStyles.note}>
            <Icon color={challengeColors.ember} name="info" size={20} />
            <Text style={quizGateStyles.noteText}>
              {labels.error ?? labels.resume}
            </Text>
          </View>
        ) : null}
        <Button
          icon="arrowRight"
          label={starting ? labels.starting : labels.start}
          loading={starting}
          onPress={onStart}
          variant="sun"
        />
      </View>
    </ScrollView>
  );
}
