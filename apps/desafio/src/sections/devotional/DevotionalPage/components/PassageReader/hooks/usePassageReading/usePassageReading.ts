import { isPassageRead } from '@ancla/contracts';
import { useEffect, useRef, useState } from 'react';

const TICK_MS = 1000;

interface UsePassageReadingOptions {
  /** The text is on screen: the clock starts and the end can be observed. */
  active: boolean;
  minSeconds: number;
}

/**
 * Tracks whether the participant went through the passage: its end scrolled into view
 * (`sentinelRef` goes right after the text) and the minimum time went by. The clock only runs
 * while the tab is visible.
 */
export function usePassageReading({
  active,
  minSeconds,
}: UsePassageReadingOptions): {
  sentinelRef: React.RefObject<HTMLDivElement | null>;
  done: boolean;
} {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [reachedEnd, setReachedEnd] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!active || !sentinel) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setReachedEnd(true);
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        setElapsedSeconds((seconds) => seconds + 1);
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [active]);

  return {
    sentinelRef,
    done: isPassageRead({ reachedEnd, elapsedSeconds, minSeconds }),
  };
}
