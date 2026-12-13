import { Pressable, StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

/** How an option looks: waiting, picked while the quiz is open, or graded (right, wrong pick, the others). */
export type QuizOptionState =
  | 'idle'
  | 'selected'
  | 'correct'
  | 'wrong'
  | 'dimmed';

interface QuizOptionProps {
  letter: string;
  text: string;
  state: QuizOptionState;
  /** "Tu respuesta" / "Correcta" on the answered rows. */
  tag?: string;
  onPress: () => void;
}

const rowTone = StyleSheet.create({
  idle: {
    backgroundColor: challengeColors.surface,
    borderColor: 'rgba(31,42,48,0.14)',
    boxShadow: '0 3px 0 rgba(31,42,48,0.08)',
  },
  selected: {
    backgroundColor: challengeColors.skyTint,
    borderColor: challengeColors.ink,
    boxShadow: `0 3px 0 ${challengeColors.ink}`,
  },
  correct: {
    backgroundColor: challengeColors.sky,
    borderColor: challengeColors.ink,
    boxShadow: `0 3px 0 ${challengeColors.ink}`,
  },
  wrong: {
    backgroundColor: challengeColors.emberTint,
    borderColor: challengeColors.ember,
  },
  dimmed: {
    backgroundColor: challengeColors.surface,
    borderColor: 'rgba(31,42,48,0.1)',
  },
} satisfies Record<QuizOptionState, object>);

const chipTone = StyleSheet.create({
  idle: { backgroundColor: challengeColors.sunTint },
  selected: { backgroundColor: challengeColors.sky },
  correct: { backgroundColor: challengeColors.paper },
  wrong: { backgroundColor: challengeColors.paper },
  dimmed: { backgroundColor: 'rgba(31,42,48,0.06)' },
} satisfies Record<QuizOptionState, object>);

const quizOptionStyles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 22,
    borderWidth: 2,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 16,
  },
  chip: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  letter: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  text: {
    ...font.semibold,
    flex: 1,
    color: challengeColors.ink,
    fontSize: 16,
    lineHeight: 22,
  },
  dimmedText: { color: challengeColors.inkMuted },
  tag: { ...font.extrabold, color: challengeColors.ink, fontSize: 12 },
});

/** One option of a question with its letter chip; once graded it shows how it went. */
export function QuizOption({
  letter,
  text,
  state,
  tag,
  onPress,
}: QuizOptionProps): React.JSX.Element {
  const pickable = state === 'idle' || state === 'selected';
  return (
    <Pressable
      accessibilityLabel={tag ? `${text}, ${tag}` : text}
      accessibilityRole="radio"
      // While the quiz is open a pick can change; once graded the options only show the result.
      accessibilityState={{
        checked: state === 'selected',
        disabled: !pickable,
      }}
      disabled={!pickable}
      onPress={onPress}
      style={[quizOptionStyles.row, rowTone[state]]}
    >
      <View style={[quizOptionStyles.chip, chipTone[state]]}>
        <Text style={quizOptionStyles.letter}>{letter}</Text>
      </View>
      <Text
        style={[
          quizOptionStyles.text,
          state === 'dimmed' && quizOptionStyles.dimmedText,
        ]}
      >
        {text}
      </Text>
      {tag ? <Text style={quizOptionStyles.tag}>{tag}</Text> : null}
    </Pressable>
  );
}
