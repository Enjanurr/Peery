import { useCallback, useEffect, useState, type DependencyList } from 'react';
import { getCached, invalidateCache, isCacheFresh, setCached } from '../utils/apiCache.ts';
import { parseApiError } from '../utils/errors.ts';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string;
  reload: () => void;
  setData: (updater: T | null | ((prev: T | null) => T | null)) => void;
}

interface UseAsyncDataOptions {
  /** Set to false to skip fetching (e.g. while a route param is invalid). Defaults to true. */
  enabled?: boolean;
  /** Optional in-memory SWR cache key. Cached data renders immediately while stale entries revalidate in background. */
  cacheKey?: string;
  /** Duration in ms before cached data is revalidated on mount. Defaults to 30_000 ms. */
  staleMs?: number;
}

const DEFAULT_STALE_MS = 30_000;

function haveDepsChanged(prev: DependencyList, next: DependencyList): boolean {
  if (prev.length !== next.length) return true;
  return next.some((item, i) => !Object.is(item, prev[i]));
}

/**
 * Loads data on mount and whenever `deps` change (clearing stale data from previous deps).
 * When `cacheKey` is supplied, cached data is shown immediately without skeletons and
 * revalidated in the background when older than `staleMs`.
 * `reload()` always forces a fresh fetch while keeping existing data visible.
 */
export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  deps: DependencyList,
  options?: UseAsyncDataOptions,
): AsyncState<T> {
  const enabled = options?.enabled ?? true;
  const cacheKey = options?.cacheKey;
  const staleMs = options?.staleMs ?? DEFAULT_STALE_MS;

  const [prevDeps, setPrevDeps] = useState<DependencyList>(deps);
  const [prevEnabled, setPrevEnabled] = useState<boolean>(enabled);
  const [prevCacheKey, setPrevCacheKey] = useState<string | undefined>(cacheKey);

  const [data, setDataState] = useState<T | null>(() => {
    if (!enabled || !cacheKey) return null;
    return getCached<T>(cacheKey)?.data ?? null;
  });
  const [loading, setLoading] = useState<boolean>(() => {
    if (!enabled) return false;
    if (!cacheKey) return true;
    return !getCached<T>(cacheKey);
  });
  const [error, setError] = useState<string>('');
  const [tick, setTick] = useState<number>(0);

  if (!enabled && prevEnabled) {
    setPrevEnabled(false);
    setDataState(null);
    setLoading(false);
    setError('');
  } else if (
    enabled &&
    (!prevEnabled || haveDepsChanged(prevDeps, deps) || prevCacheKey !== cacheKey)
  ) {
    setPrevEnabled(true);
    setPrevDeps(deps);
    setPrevCacheKey(cacheKey);
    const cached = cacheKey ? getCached<T>(cacheKey) : undefined;
    setDataState(cached ? cached.data : null);
    setLoading(!cached);
    setError('');
  }

  useEffect(() => {
    if (!enabled) return undefined;

    if (tick === 0 && cacheKey) {
      const cached = getCached<T>(cacheKey);
      if (cached && isCacheFresh(cached, staleMs)) {
        return undefined;
      }
    }

    let cancelled = false;
    fetcher()
      .then((result) => {
        if (!cancelled) {
          if (cacheKey) setCached(cacheKey, result);
          setDataState(result);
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
  }, [...deps, tick, enabled, cacheKey]);

  const reload = useCallback((): void => {
    if (!enabled) return;
    setLoading(true);
    setError('');
    setTick((t) => t + 1);
  }, [enabled]);

  const setData = useCallback(
    (updater: T | null | ((prev: T | null) => T | null)): void => {
      setDataState((prev) => {
        const next =
          typeof updater === 'function'
            ? (updater as (p: T | null) => T | null)(prev)
            : updater;
        if (cacheKey) {
          if (next === null) invalidateCache(cacheKey);
          else setCached(cacheKey, next);
        }
        return next;
      });
    },
    [cacheKey],
  );

  return { data, loading, error, reload, setData };
}
