import { useCallback, useEffect, useState } from 'react';

export type AdminPanelState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T };

/** Loads what a panel shows; `reload` repeats it after a change (a forgiven penalty, a new admin). */
export function useAdminPanel<T>(
  load: () => Promise<T>,
  deps: readonly unknown[]
): { state: AdminPanelState<T>; reload: () => void } {
  const [state, setState] = useState<AdminPanelState<T>>({ status: 'loading' });
  const [version, setVersion] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `deps` are the caller's triggers
  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', data });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { state, reload };
}
