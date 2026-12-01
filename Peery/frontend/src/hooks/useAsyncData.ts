import { useCallback, useEffect, useState, type DependencyList } from 'react';
import { parseApiError } from '../utils/errors.ts';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string;
  reload: () => void;
}

interface UseAsyncDataOptions {
  /** Set to false to skip fetching (e.g. while a route param is invalid). Defaults to true. */
  enabled?: boolean;
}

function haveDepsChanged(prev: DependencyList, next: DependencyList): boolean {
  if (prev.length !== next.length) return true;
  return next.some((item, i) => !Object.is(item, prev[i]));
}

/**
 * Loads data on mount and whenever `deps` change (clearing stale data from previous deps).
 * `reload()` refetches in place while keeping the existing data visible until the new value arrives.
 */
export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  deps: DependencyList,
  options?: UseAsyncDataOptions,
): AsyncState<T> {
  const enabled = options?.enabled ?? true;
  const [prevDeps, setPrevDeps] = useState<DependencyList>(deps);
  const [prevEnabled, setPrevEnabled] = useState<boolean>(enabled);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string>('');
  const [tick, setTick] = useState<number>(0);

  if (!enabled && prevEnabled) {
    setPrevEnabled(false);
    setData(null);
    setLoading(false);
    setError('');
  } else if (enabled && (!prevEnabled || haveDepsChanged(prevDeps, deps))) {
    setPrevEnabled(true);
    setPrevDeps(deps);
    setData(null);
    setLoading(true);
    setError('');
  }

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;
    fetcher()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError('');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(parseApiError(err).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, enabled]);

  const reload = useCallback((): void => {
    if (!enabled) return;
    setLoading(true);
    setError('');
    setTick((t) => t + 1);
  }, [enabled]);

  return { data, loading, error, reload };
}