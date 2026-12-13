import type { BibleVersion } from '@ancla/content/bibleBooks';
import type { SermonPassage } from '@ancla/contracts';
import { useEffect, useState } from 'react';
import { challengeApi } from '../../../../api';
import { quoteVerses } from '../../../../utils/quoteVerses';
import { versesIn } from '../../utils/versesIn';

export type PassageText =
  | { status: 'loading' }
  | { status: 'ready'; text: string; copyright: string }
  | { status: 'failed' };

/**
 * The whole text of a devotional's passage in the chosen version, read through the site's BFF
 * (the YouVersion key stays on the server). `failed` lets "mark as read" work without it (D-66).
 */
export function usePassageText(
  passage: SermonPassage,
  version: BibleVersion
): PassageText {
  const [state, setState] = useState<PassageText>({ status: 'loading' });
  const { book, chapter, chapterTo, verseFrom, verseTo } = passage;

  // biome-ignore lint/correctness/useExhaustiveDependencies: the passage is read by its fields
  useEffect(() => {
    setState({ status: 'loading' });
    let cancelled = false;
    const chapters = Array.from(
      { length: (chapterTo ?? chapter) - chapter + 1 },
      (_, index) => chapter + index
    );
    Promise.all(
      chapters.map((number) =>
        challengeApi.loadBibleChapter(version, book, number)
      )
    )
      .then((loaded) => {
        if (cancelled) return;
        const text = loaded
          .map((found, index) => {
            const number = chapters[index] ?? chapter;
            return found
              ? quoteVerses(found.blocks, ...versesIn(passage, number))
              : '';
          })
          .filter(Boolean)
          .join('\n\n');
        // The license asks for each version's notice with its text.
        const copyright = [
          ...new Set(loaded.map((found) => found?.copyright).filter(Boolean)),
        ].join(' ');
        setState(
          text ? { status: 'ready', text, copyright } : { status: 'failed' }
        );
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'failed' });
      });
    return () => {
      cancelled = true;
    };
  }, [version, book, chapter, chapterTo, verseFrom, verseTo]);

  return state;
}
