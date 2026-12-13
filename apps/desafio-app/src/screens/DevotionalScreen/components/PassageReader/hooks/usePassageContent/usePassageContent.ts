import { useEffect, useState } from 'react';
import { fetchCopyright, fetchPassageText } from '../../../../../../api';
import type { YouVersionConfig } from '../../../../../../config';

export type PassageContent =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; texts: string[]; copyright: string };

/**
 * Fetches each USFM reference and the version's copyright together; held in memory only (the
 * license forbids storing the text). Any failure is `error`: without attribution there is no text.
 */
export function usePassageContent(
  config: YouVersionConfig,
  references: string[]
): PassageContent {
  const [content, setContent] = useState<PassageContent>({ status: 'loading' });
  const referencesKey = references.join(',');

  // biome-ignore lint/correctness/useExhaustiveDependencies: `referencesKey` stands for `references`
  useEffect(() => {
    const controller = new AbortController();
    setContent({ status: 'loading' });
    Promise.all([
      Promise.all(
        references.map((usfm) =>
          fetchPassageText(config, usfm, controller.signal)
        )
      ),
      fetchCopyright(config, controller.signal),
    ])
      .then(([texts, copyright]) =>
        setContent({ status: 'ready', texts, copyright })
      )
      .catch(() => {
        if (!controller.signal.aborted) setContent({ status: 'error' });
      });
    return () => controller.abort();
  }, [config, referencesKey]);

  return content;
}
