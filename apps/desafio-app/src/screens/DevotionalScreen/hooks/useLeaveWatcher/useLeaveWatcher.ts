import { createLeaveTracker } from '@ancla/contracts/challenges/quizFairPlay';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/**
 * Calls `onLeave` each time the participant leaves the app while `active`: when it goes to the
 * background and they come back. `inactive` (the notification shade, a call, the app switcher
 * opening) is not a leave: only `background` is (plan 1.14).
 */
export function useLeaveWatcher(active: boolean, onLeave: () => void): void {
  const latest = useRef(onLeave);
  latest.current = onLeave;

  useEffect(() => {
    if (!active) return;
    const tracker = createLeaveTracker();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'background') tracker.markAway(Date.now());
      else if (next === 'active' && tracker.markBack(Date.now()))
        latest.current();
    });
    return () => subscription.remove();
  }, [active]);
}
