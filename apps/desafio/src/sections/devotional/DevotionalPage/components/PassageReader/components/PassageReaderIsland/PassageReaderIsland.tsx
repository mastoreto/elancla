import { cn } from '@ancla/utils';
import {
  getPassageAttribution,
  useVersion,
  YouVersionProvider,
} from '@youversion/platform-react-ui';
import '@youversion/platform-react-ui/styles.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePassageReading } from '../../hooks';
import { PASSAGE_READING_EVENT, type PassageReadingState } from '../../types';
import { type ChunkStatus, PassageChunk } from '../PassageChunk';

export interface PassageReaderLabels {
  title: string;
  loading: string;
}

interface PassageReaderIslandProps {
  appKey: string;
  versionId: number;
  references: string[];
  minSeconds: number;
  locale: string;
  labels: PassageReaderLabels;
}

// The brand body font; the SDK's own fonts are not self-hosted (license).
const BRAND_FONT =
  'var(--face-montserrat), ui-sans-serif, system-ui, sans-serif';

const passageReaderStyles = {
  container: cn('flex flex-col gap-4 rounded-[2rem] bg-challenge-sun/20 p-6'),
  title: cn('font-woodland text-3xl lowercase text-challenge-sky'),
  loading: cn('font-semibold text-challenge-bark'),
  text: cn('flex flex-col gap-4'),
  copyright: cn('text-xs leading-relaxed text-challenge-bark'),
};

function announce(state: PassageReadingState): void {
  document.documentElement.dataset.passageReading = state;
  window.dispatchEvent(
    new CustomEvent(PASSAGE_READING_EVENT, { detail: { state } })
  );
}

function PassageReaderContent({
  versionId,
  references,
  minSeconds,
  labels,
}: Omit<
  PassageReaderIslandProps,
  'appKey' | 'locale'
>): React.JSX.Element | null {
  const [statuses, setStatuses] = useState<ChunkStatus[]>(() =>
    references.map(() => 'loading')
  );
  const { version, error: versionError } = useVersion(versionId);
  const attribution = version ? getPassageAttribution(version) : null;
  const failed =
    statuses.includes('error') ||
    Boolean(versionError) ||
    (version !== undefined && version !== null && attribution === null);
  const ready =
    statuses.every((status) => status === 'ready') && attribution !== null;
  const { sentinelRef, done } = usePassageReading({
    active: ready,
    minSeconds,
  });

  const onStatus = useCallback((index: number, status: ChunkStatus) => {
    setStatuses((current) =>
      current[index] === status
        ? current
        : current.map((value, position) =>
            position === index ? status : value
          )
    );
  }, []);

  const state: PassageReadingState = useMemo(() => {
    if (failed) return 'unavailable';
    if (!ready) return 'loading';
    return done ? 'done' : 'reading';
  }, [failed, ready, done]);

  useEffect(() => announce(state), [state]);

  if (failed) return null;
  return (
    <section
      aria-labelledby="passage-title"
      className={passageReaderStyles.container}
    >
      <h2 className={passageReaderStyles.title} id="passage-title">
        {labels.title}
      </h2>
      {ready ? null : (
        <p className={passageReaderStyles.loading}>{labels.loading}</p>
      )}
      <div className={passageReaderStyles.text} hidden={!ready}>
        {references.map((reference, index) => (
          <PassageChunk
            fontFamily={BRAND_FONT}
            index={index}
            key={reference}
            onStatus={onStatus}
            reference={reference}
            versionId={versionId}
          />
        ))}
        <div aria-hidden="true" ref={sentinelRef} />
        {attribution ? (
          <p className={passageReaderStyles.copyright}>{attribution.text}</p>
        ) : null}
      </div>
    </section>
  );
}

/** The passage text from YouVersion with the version's copyright, reporting how far it was read. */
export function PassageReaderIsland({
  appKey,
  locale,
  ...content
}: PassageReaderIslandProps): React.JSX.Element {
  return (
    <YouVersionProvider appKey={appKey} locale={locale}>
      <PassageReaderContent {...content} />
    </YouVersionProvider>
  );
}
