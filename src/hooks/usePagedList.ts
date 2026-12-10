import { useCallback, useEffect, useRef, useState } from 'react';
import type { DependencyList } from 'react';
import type { PageResponse } from '@/types';

export interface PagedFetcherParams {
  page: number;
  limit: number;
}

export interface UsePagedListOptions {
  /** Initial number of rows per page. */
  limit?: number;
  /** Extra values that should trigger a refetch (e.g. a search term). */
  deps?: DependencyList;
}

/**
 * Loads one page of a PageDTO-shaped response and keeps pagination state.
 * A ref is used for the fetcher so callers can pass inline functions without
 * causing an infinite request loop.
 */
export function usePagedList<T>(
  fetcher: (params: PagedFetcherParams) => Promise<PageResponse<T>>,
  options: UsePagedListOptions = {},
) {
  const { limit: initialLimit = 10, deps = [] } = options;

  const [page, setPageState] = useState(1);
  const [limit, setLimitState] = useState(initialLimit);
  const [data, setData] = useState<PageResponse<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetcherRef
      .current({ page, limit })
      .then((response) => {
        if (!cancelled) setData(response);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Failed to load data.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // deps are provided by the caller on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, reloadKey, ...deps]);

  const setPage = useCallback((next: number) => {
    setPageState(Math.max(1, next));
  }, []);

  const setLimit = useCallback((next: number) => {
    setLimitState(next);
    setPageState(1);
  }, []);

  const refresh = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  return {
    items: data?.list ?? [],
    pagination: data?.pagination,
    loading,
    error,
    page,
    limit,
    setPage,
    setLimit,
    refresh,
  };
}
