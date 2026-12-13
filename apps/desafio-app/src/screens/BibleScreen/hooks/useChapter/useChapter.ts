import type { BibleVersion } from '@ancla/content/bibleBooks';
import type { BibleChapterDto } from '@ancla/content/bibleText';
import { useEffect, useState } from 'react';
import { challengeApi } from '../../../../api';

export type ChapterState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; chapter: BibleChapterDto };

/** A chapter in a version; `attempt` reloads it after an error. */
export function useChapter(
  version: BibleVersion,
  book: string,
  chapter: number,
  attempt: number
): ChapterState {
  const [state, setState] = useState<ChapterState>({ status: 'loading' });

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` is the reload trigger
  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    challengeApi
      .loadBibleChapter(version, book, chapter)
      .then((loaded) => {
        if (!cancelled)
          setState(
            loaded ? { status: 'ready', chapter: loaded } : { status: 'error' }
          );
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [version, book, chapter, attempt]);

  return state;
}
