import { BibleTextView, usePassage } from '@youversion/platform-react-ui';
import { useEffect } from 'react';

export type ChunkStatus = 'loading' | 'ready' | 'error';

interface PassageChunkProps {
  /** One USFM reference; the API does not take a range across chapters. */
  reference: string;
  versionId: number;
  index: number;
  fontFamily: string;
  onStatus: (index: number, status: ChunkStatus) => void;
}

/** One chapter (or part of it) of the passage, in the brand font, with the status reported up. */
export function PassageChunk({
  reference,
  versionId,
  index,
  fontFamily,
  onStatus,
}: PassageChunkProps): React.JSX.Element {
  const { passage, loading, error } = usePassage({
    versionId,
    usfm: reference,
  });
  const status: ChunkStatus = error
    ? 'error'
    : loading || !passage
      ? 'loading'
      : 'ready';

  useEffect(() => onStatus(index, status), [index, status, onStatus]);

  return (
    <BibleTextView
      fontFamily={fontFamily as never}
      fontSize={18}
      lineHeight={1.7}
      passageState={{ passage, loading, error }}
      reference={reference}
      showVerseNumbers
      theme="light"
      versionId={versionId}
    />
  );
}
