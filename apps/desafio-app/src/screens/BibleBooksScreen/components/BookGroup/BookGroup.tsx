import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../../../components/Icon';
import { challengeColors, font } from '../../../../theme';

interface BookGroupBook {
  code: string;
  name: string;
  chapters: number;
}

interface BookGroupProps {
  books: BookGroupBook[];
  openBook: string | null;
  /** The chapter open in the reader, drawn in ink. */
  current: { book: string; chapter: number };
  /** Chapters of the challenge's readings, drawn in sky. */
  marked: ReadonlyMap<string, ReadonlySet<number>>;
  labels: {
    chapters: (count: number) => string;
    chaptersShort: (count: number) => string;
    inChallenge: string;
    openNow: string;
  };
  onToggle: (book: string) => void;
  onChapter: (book: string, chapter: number) => void;
}

const COLUMNS = 6;
const GAP = 8;
const NONE: ReadonlySet<number> = new Set();

const bookGroupStyles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: challengeColors.surface,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
  },
  divided: { borderTopWidth: 1, borderTopColor: 'rgba(31,42,48,0.07)' },
  open: { backgroundColor: challengeColors.skyTint },
  name: { ...font.bold, flex: 1, color: challengeColors.ink, fontSize: 16 },
  nameOpen: { ...font.extrabold },
  count: { ...font.semibold, color: challengeColors.bark, fontSize: 13 },
  countOpen: { ...font.bold },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    paddingHorizontal: 14,
    paddingBottom: 16,
  },
  chapter: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: challengeColors.surface,
  },
  chapterMarked: { backgroundColor: challengeColors.sky },
  chapterCurrent: { backgroundColor: challengeColors.ink },
  chapterText: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  chapterTextCurrent: { color: challengeColors.paper },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendBox: { width: 12, height: 12, borderRadius: 4 },
  legendSky: {
    borderWidth: 1.5,
    borderColor: 'rgba(31,42,48,0.25)',
    backgroundColor: challengeColors.sky,
  },
  legendInk: { backgroundColor: challengeColors.ink },
  legendText: { ...font.bold, color: challengeColors.ink, fontSize: 12 },
});

/** A white card of books; an open book shows its chapters six to a row. */
export function BookGroup({
  books,
  openBook,
  current,
  marked,
  labels,
  onToggle,
  onChapter,
}: BookGroupProps): React.JSX.Element {
  // Six square cells to a row: their side comes from the grid's measured width.
  const [cell, setCell] = useState(0);
  return (
    <View style={bookGroupStyles.card}>
      {books.map((book, index) => {
        const open = book.code === openBook;
        const bookMarks = marked.get(book.code) ?? NONE;
        return (
          <View
            key={book.code}
            style={[
              index > 0 && bookGroupStyles.divided,
              open && bookGroupStyles.open,
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              onPress={() => onToggle(book.code)}
              style={bookGroupStyles.row}
            >
              <Text
                style={[bookGroupStyles.name, open && bookGroupStyles.nameOpen]}
              >
                {book.name}
              </Text>
              <Text
                style={[
                  bookGroupStyles.count,
                  open && bookGroupStyles.countOpen,
                ]}
              >
                {open
                  ? labels.chapters(book.chapters)
                  : labels.chaptersShort(book.chapters)}
              </Text>
              <Icon
                color={open ? challengeColors.ink : challengeColors.bark}
                name={open ? 'chevronUp' : 'chevronDown'}
                size={18}
                strokeWidth={open ? 2.6 : 2.4}
              />
            </Pressable>
            {open ? (
              <>
                <View
                  onLayout={({ nativeEvent }) =>
                    setCell(
                      (nativeEvent.layout.width - 28 - (COLUMNS - 1) * GAP) /
                        COLUMNS
                    )
                  }
                  style={bookGroupStyles.grid}
                >
                  {Array.from(
                    { length: book.chapters },
                    (_, chapterIndex) => chapterIndex + 1
                  ).map((chapter) => {
                    const isCurrent =
                      current.book === book.code && current.chapter === chapter;
                    return (
                      <Pressable
                        accessibilityLabel={`${book.name} ${chapter}`}
                        accessibilityRole="link"
                        accessibilityState={{ selected: isCurrent }}
                        key={chapter}
                        onPress={() => onChapter(book.code, chapter)}
                        style={[
                          bookGroupStyles.chapter,
                          { width: cell, height: cell },
                          bookMarks.has(chapter) &&
                            bookGroupStyles.chapterMarked,
                          isCurrent && bookGroupStyles.chapterCurrent,
                        ]}
                      >
                        <Text
                          style={[
                            bookGroupStyles.chapterText,
                            isCurrent && bookGroupStyles.chapterTextCurrent,
                          ]}
                        >
                          {chapter}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={bookGroupStyles.legend}>
                  <View style={bookGroupStyles.legendItem}>
                    <View
                      style={[
                        bookGroupStyles.legendBox,
                        bookGroupStyles.legendSky,
                      ]}
                    />
                    <Text style={bookGroupStyles.legendText}>
                      {labels.inChallenge}
                    </Text>
                  </View>
                  <View style={bookGroupStyles.legendItem}>
                    <View
                      style={[
                        bookGroupStyles.legendBox,
                        bookGroupStyles.legendInk,
                      ]}
                    />
                    <Text style={bookGroupStyles.legendText}>
                      {labels.openNow}
                    </Text>
                  </View>
                </View>
              </>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
