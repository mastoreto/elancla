import { useEffect, useRef, useState } from 'react';

const MS_PER_SECOND = 1000;

/**
 * Seconds left until `deadline` (a timestamp), counting down each second; `onExpire` fires once
 * when it reaches 0. Stops when `running` turns false.
 */
export function useCountdown(
  deadline: number,
  running: boolean,
  onExpire: () => void
): number {
  const secondsLeft = () =>
    Math.max(0, Math.ceil((deadline - Date.now()) / MS_PER_SECOND));
  const [left, setLeft] = useState(secondsLeft);
  const latest = useRef(onExpire);
  latest.current = onExpire;

  // biome-ignore lint/correctness/useExhaustiveDependencies: `secondsLeft` only reads `deadline`
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const next = secondsLeft();
      setLeft(next);
      if (next === 0) {
        clearInterval(timer);
        latest.current();
      }
    };
    const timer = setInterval(tick, MS_PER_SECOND);
    tick();
    return () => clearInterval(timer);
  }, [deadline, running]);

  return left;
}
