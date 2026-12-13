import { bibleBookName, challengeChapters } from '@ancla/content/bibleBooks';
import { normalizeSearch } from '@ancla/contracts/challenges/challengeSearch';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../components/Icon';
import {
  BackHeader,
  Screen,
  SearchField,
  SectionLabel,
  Segmented,
} from '../../components/ui';
import { useChallengeContent } from '../../context';
import { useMessages, usePreference } from '../../hooks';
import { challengeColors, font } from '../../theme';
import { interpolate } from '../../utils/interpolate';
import { BookGroup } from './components/BookGroup';
import { bookGroups } from './utils/bookGroups';
import { parseCitation } from './utils/parseCitation';

type Testament = 'old' | 'new';

const isList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');
const isPosition = (
  value: unknown
): value is { book: string; chapter: number } | null =>
  value === null ||
  (typeof value === 'object' &&
    value !== null &&
    'book' in value &&
    'chapter' in value);

const bibleBooksStyles = StyleSheet.create({
  top: { gap: 14 },
  recent: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    backgroundColor: challengeColors.sunTint,
    paddingHorizontal: 14,
  },
  chipText: { ...font.extrabold, color: challengeColors.ink, fontSize: 13 },
  group: { gap: 8 },
  jump: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 24,
    backgroundColor: challengeColors.sky,
    paddingHorizontal: 18,
  },
  jumpText: {
    ...font.extrabold,
    flex: 1,
    color: challengeColors.ink,
    fontSize: 16,
  },
  empty: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 15,
    textAlign: 'center',
  },
});

/** "Ir a un pasaje": search, recent chapters and every book by testament, opening into its chapters. */
export function BibleBooksScreen(): React.JSX.Element {
  const router = useRouter();
  const { locale, messages } = useMessages();
  const { state } = useChallengeContent();
  const text = messages.bible;
  const [recent] = usePreference<string[]>('bible-recent', [], isList);
  const [position] = usePreference<{ book: string; chapter: number } | null>(
    'bible-position',
    null,
    isPosition
  );
  const challenge = state.status === 'ready' ? state.challenge : null;
  // The chapter the reader shows: the one opened last, else today's reading.
  const latest = challenge?.devotionals
    .filter((item) => item.state === 'published')
    .at(-1);
  const current =
    position ??
    (latest
      ? { book: latest.passage.book, chapter: latest.passage.chapter }
      : { book: 'Matt', chapter: 1 });
  const [testament, setTestament] = useState<Testament>(
    () =>
      bookGroups().find((group) =>
        group.books.some((book) => book.code === current.book)
      )?.testament ?? 'new'
  );
  const [openBook, setOpenBook] = useState<string | null>(current.book);
  const [query, setQuery] = useState('');
  const nameOf = (code: string) => bibleBookName(code, locale);
  const marked = challengeChapters([
    ...(challenge?.edition?.readings.map((reading) => reading.passage) ?? []),
    ...(challenge?.devotionals.map((devotional) => devotional.passage) ?? []),
  ]);
  const open = (book: string, chapter: number) =>
    router.navigate({
      pathname: '/biblia',
      params: { book, chapter: String(chapter) },
    });
  const needle = normalizeSearch(query);
  const citation = needle ? parseCitation(query, nameOf) : null;
  const groups = bookGroups()
    .filter((group) => (needle ? true : group.testament === testament))
    .map((group) => ({
      ...group,
      books: group.books
        .map((book) => ({ ...book, name: nameOf(book.code) }))
        .filter(
          (book) =>
            !needle ||
            normalizeSearch(book.name).includes(needle) ||
            citation?.book === book.code
        ),
    }))
    .filter((group) => group.books.length > 0);
  const groupLabels = {
    chapters: (count: number) =>
      count === 1 ? text.chapterOne : interpolate(text.chapters, { count }),
    chaptersShort: (count: number) =>
      interpolate(text.chaptersShort, { count }),
    inChallenge: text.inChallenge,
    openNow: text.openNow,
  };

  return (
    <Screen gap={20}>
      <View style={bibleBooksStyles.top}>
        <BackHeader icon="close" title={text.pickerTitle} />
        <SearchField
          height={50}
          onChange={setQuery}
          placeholder={text.pickerSearch}
          value={query}
        />
        {recent.length > 0 && !needle ? (
          <View
            accessibilityLabel={text.recent}
            style={bibleBooksStyles.recent}
          >
            {recent.map((key) => {
              const [book = '', chapter = '1'] = key.split('.');
              return (
                <Pressable
                  accessibilityRole="link"
                  key={key}
                  onPress={() => open(book, Number(chapter))}
                  style={bibleBooksStyles.chip}
                >
                  <Icon name="history" size={14} strokeWidth={2.4} />
                  <Text
                    style={bibleBooksStyles.chipText}
                  >{`${nameOf(book)} ${chapter}`}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {needle ? null : (
          <Segmented
            onChange={setTestament}
            options={[
              { value: 'old', label: text.oldTestament },
              { value: 'new', label: text.newTestament },
            ]}
            value={testament}
          />
        )}
      </View>
      {citation?.chapter ? (
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            citation.chapter && open(citation.book, citation.chapter)
          }
          style={bibleBooksStyles.jump}
        >
          <Icon name="book" size={18} strokeWidth={2.2} />
          <Text
            style={bibleBooksStyles.jumpText}
          >{`${nameOf(citation.book)} ${citation.chapter}`}</Text>
          <Icon name="arrowRight" size={18} strokeWidth={2.4} />
        </Pressable>
      ) : null}
      {groups.length === 0 ? (
        <Text style={bibleBooksStyles.empty}>{text.noResults}</Text>
      ) : null}
      {groups.map((group) => (
        <View key={group.group} style={bibleBooksStyles.group}>
          <SectionLabel>{text.groups[group.group]}</SectionLabel>
          <BookGroup
            books={group.books}
            current={current}
            labels={groupLabels}
            marked={marked}
            onChapter={open}
            onToggle={(book) =>
              setOpenBook((value) => (value === book ? null : book))
            }
            openBook={
              needle && group.books.length === 1
                ? (group.books[0]?.code ?? null)
                : openBook
            }
          />
        </View>
      ))}
    </Screen>
  );
}
