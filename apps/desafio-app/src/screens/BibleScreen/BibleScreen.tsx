import {
  BIBLE_VERSIONS,
  type BibleVersion,
  bibleBookName,
} from '@ancla/content/bibleBooks';
import { BIBLE_BOOKS } from '@ancla/contracts/sermons/bibleBooks';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { challengeApi } from '../../api';
import { TAB_BAR_SPACE } from '../../components/TabBar';
import { StateMessage } from '../../components/ui';
import { useChallengeContent } from '../../context';
import { useBibleVersion, useMessages, usePreference } from '../../hooks';
import { challengeColors, font } from '../../theme';
import { interpolate } from '../../utils/interpolate';
import { quoteVerses } from '../../utils/quoteVerses';
import { BIBLE_TOP_BAR_HEIGHT, BibleTopBar } from './components/BibleTopBar';
import { ChapterNav } from './components/ChapterNav';
import { ChapterText } from './components/ChapterText';
import { VerseSheet } from './components/VerseSheet';
import { VersionSheet } from './components/VersionSheet';
import { useBibleNotes, verseKey } from './hooks/useBibleNotes';
import { useChapter } from './hooks/useChapter';
import { type ChapterRef, chapterNeighbors } from './utils/chapterNeighbors';

const TEXT_SCALES = [1, 1.12, 1.25] as const;
const isScale = (value: unknown): value is number =>
  typeof value === 'number' && TEXT_SCALES.includes(value as 1);
const isChapterRef = (value: unknown): value is ChapterRef =>
  typeof value === 'object' &&
  value !== null &&
  BIBLE_BOOKS.some((book) => book.code === (value as ChapterRef).book) &&
  Number.isInteger((value as ChapterRef).chapter);
const FALLBACK: ChapterRef = { book: 'Matt', chapter: 1 };
const RECENT_LIMIT = 3;

const bibleScreenStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: challengeColors.paper },
  content: { gap: 18, paddingHorizontal: 24 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    backgroundColor: challengeColors.sunTint,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bannerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: challengeColors.ember,
  },
  bannerText: {
    ...font.bold,
    flex: 1,
    color: challengeColors.ink,
    fontSize: 13,
    lineHeight: 18,
  },
  bannerLink: {
    ...font.extrabold,
    color: challengeColors.ink,
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  heading: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  number: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 64,
    lineHeight: 64,
  },
  book: { ...font.bold, color: challengeColors.bark, fontSize: 15 },
  copyright: {
    ...font.regular,
    color: challengeColors.bark,
    fontSize: 12,
    lineHeight: 17,
  },
  footer: { position: 'absolute', left: 0, right: 0 },
});

/** "Bible": a chapter in the chosen version, today's verses marked, and the actions on a verse. */
export function BibleScreen(): React.JSX.Element {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { locale, messages } = useMessages();
  const { state: content } = useChallengeContent();
  const params = useLocalSearchParams<{ book?: string; chapter?: string }>();
  const { version, setVersion } = useBibleVersion();
  const [scale, setScale] = usePreference<number>('reading-size', 1, isScale);
  const [position, setPosition] = usePreference<ChapterRef | null>(
    'bible-position',
    null,
    (value): value is ChapterRef | null => value === null || isChapterRef(value)
  );
  const [recent, setRecent] = usePreference<string[]>(
    'bible-recent',
    [],
    (value): value is string[] => Array.isArray(value)
  );
  const notes = useBibleNotes();
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);
  const [compare, setCompare] = useState<Partial<Record<BibleVersion, string>>>(
    {}
  );
  const text = messages.bible;

  // Today's devotional: the reader opens on its chapter until the person moves.
  const challenge = content.status === 'ready' ? content.challenge : null;
  const latest =
    challenge?.devotionals
      .filter((item) => item.state === 'published')
      .at(-1) ?? null;
  const fromParams =
    params.book && params.chapter
      ? { book: params.book, chapter: Number(params.chapter) }
      : null;
  const current: ChapterRef =
    (fromParams && isChapterRef(fromParams) ? fromParams : null) ??
    position ??
    (latest
      ? { book: latest.passage.book, chapter: latest.passage.chapter }
      : FALLBACK);

  // Only a chapter the person opened is remembered: until then the reader follows today's reading.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the opened chapter changes
  useEffect(() => {
    setSelected(null);
    if (!fromParams || !isChapterRef(fromParams)) return;
    if (
      position?.book === fromParams.book &&
      position.chapter === fromParams.chapter
    )
      return;
    setPosition(fromParams);
    const key = `${fromParams.book}.${fromParams.chapter}`;
    setRecent(
      [key, ...recent.filter((item) => item !== key)].slice(0, RECENT_LIMIT)
    );
  }, [current.book, current.chapter]);

  const state = useChapter(version, current.book, current.chapter, attempt);
  const bookName = bibleBookName(current.book, locale);
  const label = (ref: ChapterRef) =>
    `${bibleBookName(ref.book, locale)} ${ref.chapter}`;
  const go = (ref: ChapterRef) =>
    router.setParams({ book: ref.book, chapter: String(ref.chapter) });
  const neighbors = chapterNeighbors(current);
  const passage = latest?.passage;
  const isTodayChapter =
    passage &&
    passage.book === current.book &&
    passage.chapter === current.chapter &&
    passage.verseFrom !== undefined;
  const todayVerses = isTodayChapter
    ? {
        from: passage.verseFrom ?? 1,
        to:
          passage.chapterTo === undefined
            ? (passage.verseTo ?? passage.verseFrom ?? 1)
            : 999,
      }
    : null;
  const highlightsHere = Object.fromEntries(
    Object.entries(notes.highlights)
      .filter(([key]) => key.startsWith(`${current.book}.${current.chapter}.`))
      .map(([key, color]) => [Number(key.split('.').at(-1)), color])
  );
  const selectedKey =
    selected === null
      ? null
      : verseKey(current.book, current.chapter, selected);
  const selectedRef =
    selected === null ? '' : `${bookName} ${current.chapter}:${selected}`;
  const compareVerse = selected ?? todayVerses?.from ?? 1;

  // The version sheet compares one verse in every version: load the chapter in each one.
  useEffect(() => {
    if (!picking) return;
    let cancelled = false;
    setCompare({});
    for (const other of BIBLE_VERSIONS) {
      void challengeApi
        .loadBibleChapter(other, current.book, current.chapter)
        .then((loaded) => {
          if (!cancelled && loaded)
            setCompare((previous) => ({
              ...previous,
              [other]: quoteVerses(loaded.blocks, compareVerse, compareVerse),
            }));
        })
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [picking, current.book, current.chapter, compareVerse]);

  const verseText = (): string =>
    state.status === 'ready' && selected !== null
      ? quoteVerses(state.chapter.blocks, selected, selected)
      : '';

  return (
    <View style={bibleScreenStyles.container}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          bibleScreenStyles.content,
          {
            paddingTop: top + BIBLE_TOP_BAR_HEIGHT + 20,
            paddingBottom:
              bottom + TAB_BAR_SPACE + (selected === null ? 32 : 200),
          },
        ]}
      >
        {todayVerses && latest?.slug ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(`/dia/${latest.slug}`)}
            style={bibleScreenStyles.banner}
          >
            <View style={bibleScreenStyles.bannerDot} />
            <Text style={bibleScreenStyles.bannerText}>
              {interpolate(
                todayVerses.from === todayVerses.to
                  ? text.todayBannerOne
                  : text.todayBanner,
                {
                  from: todayVerses.from,
                  to: todayVerses.to,
                }
              )}
            </Text>
            <Text style={bibleScreenStyles.bannerLink}>
              {interpolate(text.goToDay, { day: latest.day })}
            </Text>
          </Pressable>
        ) : null}
        <View style={bibleScreenStyles.heading}>
          <Text accessibilityRole="header" style={bibleScreenStyles.number}>
            {current.chapter}
          </Text>
          <Text style={bibleScreenStyles.book}>{bookName}</Text>
        </View>
        {state.status === 'loading' ? (
          <StateMessage loading={messages.loading} />
        ) : null}
        {state.status === 'error' ? (
          <StateMessage
            message={text.loadError}
            onRetry={() => setAttempt((count) => count + 1)}
            retryLabel={messages.retry}
          />
        ) : null}
        {state.status === 'ready' ? (
          <ChapterText
            blocks={state.chapter.blocks}
            highlights={highlightsHere}
            onVerse={(verse) =>
              setSelected((value) => (value === verse ? null : verse))
            }
            scale={scale}
            selected={selected}
            todayVerses={todayVerses}
          />
        ) : null}
        <ChapterNav
          labels={{ previous: text.previous, next: text.next }}
          next={
            neighbors.next
              ? {
                  label: label(neighbors.next),
                  onPress: () => neighbors.next && go(neighbors.next),
                }
              : null
          }
          previous={
            neighbors.previous
              ? {
                  label: label(neighbors.previous),
                  onPress: () => neighbors.previous && go(neighbors.previous),
                }
              : null
          }
        />
        {state.status === 'ready' ? (
          <Text style={bibleScreenStyles.copyright}>
            {state.chapter.copyright}
          </Text>
        ) : null}
      </ScrollView>
      <BibleTopBar
        labels={{
          version: interpolate(text.versionLabel, { version }),
          search: text.searchLabel,
          textSize: text.textSize,
        }}
        onPassage={() => router.push('/libros')}
        onSearch={() =>
          router.push({ pathname: '/libros', params: { buscar: '1' } })
        }
        onTextSize={() =>
          setScale(
            TEXT_SCALES[
              (TEXT_SCALES.indexOf(scale as 1) + 1) % TEXT_SCALES.length
            ] ?? 1
          )
        }
        onVersion={() => setPicking(true)}
        reference={label(current)}
        version={version}
      />
      {selected !== null && selectedKey ? (
        <View
          style={[
            bibleScreenStyles.footer,
            { bottom: bottom + TAB_BAR_SPACE - 22 },
          ]}
        >
          <VerseSheet
            highlight={notes.highlights[selectedKey] ?? null}
            labels={{
              close: text.close,
              highlight: text.highlightLabel,
              colors: {
                sun: text.highlightSun,
                sky: text.highlightSky,
                ember: text.highlightEmber,
                none: text.highlightNone,
              },
              copy: text.copy,
              share: text.share,
              save: text.save,
              saved: text.saved,
            }}
            onClose={() => setSelected(null)}
            onCopy={() =>
              void Clipboard.setStringAsync(
                `“${verseText()}” ${selectedRef} (${version})`
              )
            }
            onHighlight={(color) => notes.setHighlight(selectedKey, color)}
            onSave={() => notes.toggleBookmark(selectedKey)}
            onShare={() =>
              void Share.share({
                message: `“${verseText()}” ${selectedRef} (${version})`,
              })
            }
            reference={selectedRef}
            saved={notes.bookmarks.includes(selectedKey)}
          />
        </View>
      ) : null}
      <VersionSheet
        compare={{
          title: interpolate(text.compare, {
            reference: `${bookName} ${current.chapter}:${compareVerse}`,
          }),
          note: text.compareNote,
          texts: compare,
        }}
        labels={{ title: text.version, close: text.close }}
        names={text.names}
        notes={text.versions}
        onChange={setVersion}
        onClose={() => setPicking(false)}
        value={version}
        visible={picking}
      />
    </View>
  );
}
