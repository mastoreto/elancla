import { useCallback, useEffect, useState } from 'react';
import {
  loadPreference,
  type PreferenceKey,
  savePreference,
} from '../../lib/preferenceStore';

/** A choice kept on the phone: `fallback` until the saved one loads, saved on every change. */
export function usePreference<T>(
  key: PreferenceKey,
  fallback: T,
  isValid: (value: unknown) => value is T
): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(fallback);

  // biome-ignore lint/correctness/useExhaustiveDependencies: loads once per key
  useEffect(() => {
    let cancelled = false;
    void loadPreference(key, isValid).then((saved) => {
      if (!cancelled && saved !== null) setValue(saved);
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const update = useCallback(
    (next: T) => {
      setValue(next);
      void savePreference(key, next).catch(() => undefined);
    },
    [key]
  );
  return [value, update];
}
