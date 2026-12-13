import type { BibleVersion } from '@ancla/content/bibleBooks';
import { useEffect, useState } from 'react';
import { challengeApi } from '../../../../api';
import { quoteVerses } from '../../../../utils/quoteVerses';

interface PassageRange {
  book: string;
  chapter: number;
  verseFrom?: number;
  verseTo?: number;
  chapterTo?: number;
}

// A card quotes a few verses; the full passage is one tap away in the Bible tab.
const MAX_QUOTED_VERSES = 3;

/** The first verses of a devotional's passage in the chosen version, or `null` (no verses, offline). */
export function usePassageQuote(
  passage: PassageRange,
  version: BibleVersion
): string | null {
  const [quote, setQuote] = useState<string | null>(null);
  const { book, chapter, verseFrom, verseTo, chapterTo } = passage;

  useEffect(() => {
    setQuote(null);
    if (verseFrom === undefined) return;
    let cancelled = false;
    const last =
      chapterTo === undefined && verseTo !== undefined ? verseTo : verseFrom;
    challengeApi
      .loadBibleChapter(version, book, chapter)
      .then((loaded) => {
        if (cancelled || !loaded) return;
        const text = quoteVerses(
          loaded.blocks,
          verseFrom,
          Math.min(last, verseFrom + MAX_QUOTED_VERSES - 1)
        );
        setQuote(text || null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [version, book, chapter, verseFrom, verseTo, chapterTo]);

  return quote;
}
