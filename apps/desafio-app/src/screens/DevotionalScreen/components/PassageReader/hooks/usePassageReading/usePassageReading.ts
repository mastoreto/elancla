import { isPassageRead } from '@ancla/contracts';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const TICK_MS = 1000;

/** Seconds with the passage on screen (only while the app is in the foreground) vs. the minimum. */
export function usePassageReading(
  active: boolean,
  reachedEnd: boolean,
  minSeconds: number
): boolean {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') {
        setElapsedSeconds((seconds) => seconds + 1);
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [active]);

  return isPassageRead({ reachedEnd, elapsedSeconds, minSeconds });
}
