import { useCallback, useEffect, useState, type DependencyList } from 'react';
import { parseApiError } from '../utils/errors.ts';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string;
  reload: () => void;
}

function haveDepsChanged(prev: DependencyList, next: DependencyList): boolean {
  if (prev.length !== next.length) return true;
  return next.some((item, i) => !Object.is(item, prev[i]));
}

/**
 * Loads data on mount and whenever `deps` change (clearing stale data from previous deps).
 * `reload()` refetches in place while keeping the existing data visible until the new value arrives.
 */
export function useAsyncData<T>(fetcher: () => Promise<T>, deps: DependencyList): AsyncState<T> {
  const [prevDeps, setPrevDeps] = useState<DependencyList>(deps);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [tick, setTick] = useState<number>(0);

  if (haveDepsChanged(prevDeps, deps)) {
    setPrevDeps(deps);
    setData(null);
    setLoading(true);
    setError('');
  }

  useEffect(() => {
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
  }, [...deps, tick]);

  const reload = useCallback((): void => {
    setLoading(true);
    setError('');
    setTick((t) => t + 1);
  }, []);

  return { data, loading, error, reload };
}