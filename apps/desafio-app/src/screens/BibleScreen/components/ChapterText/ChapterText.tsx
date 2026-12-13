import type { BibleBlock, BibleSpan } from '@ancla/content/bibleText';
import { StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../../theme';

export type HighlightColor = 'sun' | 'sky' | 'ember';

interface ChapterTextProps {
  blocks: BibleBlock[];
  /** Today's reading: the first verse in sun, the rest in light sun (the design). */
  todayVerses: { from: number; to: number } | null;
  highlights: Readonly<Record<number, HighlightColor>>;
  selected: number | null;
  scale: number;
  onVerse: (verse: number) => void;
}

interface VerseRun {
  verse: number;
  spans: BibleSpan[];
}

const TEXT_SIZE = 18;
const LINE_HEIGHT = 31;

const HIGHLIGHTS: Record<HighlightColor, string> = {
  sun: challengeColors.sun,
  sky: challengeColors.skyTint,
  ember: challengeColors.emberTint,
};

const chapterTextStyles = StyleSheet.create({
  container: { gap: 12 },
  block: { ...font.regular, color: challengeColors.ink },
  poetry: { paddingLeft: 16 },
  poetryIndent: { paddingLeft: 36 },
  title: {
    ...font.semibold,
    color: challengeColors.bark,
    fontStyle: 'italic',
    fontSize: 15,
  },
  number: { ...font.extrabold, color: challengeColors.bark, fontSize: 12 },
  numberStrong: { color: challengeColors.ink },
  smallCaps: { fontSize: 14, letterSpacing: 0.6 },
  italic: { fontStyle: 'italic' },
  selected: {
    textDecorationLine: 'underline',
    textDecorationColor: challengeColors.ink,
  },
});

/** Splits a block's spans at each verse label: a verse can begin mid-paragraph or continue from the last one. */
function runsOf(block: BibleBlock, carry: number): VerseRun[] {
  const runs: VerseRun[] = [];
  let current: VerseRun = { verse: carry, spans: [] };
  for (const span of block.spans) {
    if (span.verse !== undefined) {
      if (current.spans.length > 0) runs.push(current);
      current = { verse: span.verse, spans: [span] };
    } else current.spans.push(span);
  }
  if (current.spans.length > 0) runs.push(current);
  return runs;
}

/** A chapter drawn natively: verse numbers, poetry indents, highlights; a verse opens its actions on tap. */
export function ChapterText({
  blocks,
  todayVerses,
  highlights,
  selected,
  scale,
  onVerse,
}: ChapterTextProps): React.JSX.Element {
  const size = { fontSize: TEXT_SIZE * scale, lineHeight: LINE_HEIGHT * scale };
  let carry = 0;
  const background = (verse: number): string | undefined => {
    const own = highlights[verse];
    if (own) return HIGHLIGHTS[own];
    if (!todayVerses || verse < todayVerses.from || verse > todayVerses.to)
      return undefined;
    return verse === todayVerses.from
      ? challengeColors.sun
      : challengeColors.sunTint;
  };
  return (
    <View style={chapterTextStyles.container}>
      {blocks.map((block, blockIndex) => {
        const runs = runsOf(block, carry);
        carry = runs.at(-1)?.verse ?? carry;
        if (block.kind === 'title')
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a chapter's blocks never reorder
            <Text key={blockIndex} style={chapterTextStyles.title}>
              {block.spans.map((span) => span.text).join('')}
            </Text>
          );
        return (
          <Text
            // biome-ignore lint/suspicious/noArrayIndexKey: a chapter's blocks never reorder
            key={blockIndex}
            style={[
              chapterTextStyles.block,
              size,
              block.kind === 'poetry' && chapterTextStyles.poetry,
              block.kind === 'poetryIndent' && chapterTextStyles.poetryIndent,
            ]}
          >
            {runs.map((run, runIndex) => (
              <Text
                // biome-ignore lint/suspicious/noArrayIndexKey: runs follow the text
                key={runIndex}
                onPress={run.verse > 0 ? () => onVerse(run.verse) : undefined}
                style={[
                  { backgroundColor: background(run.verse) },
                  selected === run.verse && chapterTextStyles.selected,
                ]}
              >
                {run.spans.map((span, spanIndex) =>
                  span.verse !== undefined ? (
                    <Text
                      // biome-ignore lint/suspicious/noArrayIndexKey: spans follow the text
                      key={spanIndex}
                      style={[
                        chapterTextStyles.number,
                        background(run.verse) === challengeColors.sun &&
                          chapterTextStyles.numberStrong,
                      ]}
                    >
                      {`${span.verse}\u00a0`}
                    </Text>
                  ) : (
                    <Text
                      // biome-ignore lint/suspicious/noArrayIndexKey: spans follow the text
                      key={spanIndex}
                      style={[
                        span.smallCaps && chapterTextStyles.smallCaps,
                        span.italic && chapterTextStyles.italic,
                      ]}
                    >
                      {span.smallCaps ? span.text.toUpperCase() : span.text}
                    </Text>
                  )
                )}
              </Text>
            ))}
          </Text>
        );
      })}
    </View>
  );
}
