import type { ExerciseListItem } from "@mirra/contracts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { listExercises } from "@/lib/api/exercise-library";
import { errorMessage, logger } from "@/lib/logger";

import { rememberItems } from "./library-item";
import { createPageCache, mergePage, searchKey, type SearchPages, type SearchParams } from "./search-state";

/** Typing pause before a request (AMI-200). */
export const SEARCH_DEBOUNCE_MS = 250;
const PAGE_SIZE = 20;

/** Shared across hub + swap sheet so a search done in one is instant in the other. */
const cache = createPageCache();

export type SearchStatus = "loading" | "ready" | "error";

export type ExerciseSearch = {
  readonly items: readonly ExerciseListItem[];
  readonly total: number;
  readonly status: SearchStatus;
  readonly loadingMore: boolean;
  readonly refreshing: boolean;
  readonly hasMore: boolean;
  /** The query the shown results belong to (debounced). */
  readonly settledQuery: string;
  readonly loadMore: () => void;
  readonly refresh: () => Promise<void>;
};

const useDebounced = (value: string, ms: number): string => {
  const [v, setV] = useState(value);
  useEffect(() => {
    if (!value.trim()) return setV(value); // clearing the field is instant
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
};

/**
 * Server-side library search: debounced query, cursor pages (onEndReached), pull to refresh,
 * request cancelation on every new search, LRU page cache per (query, filters).
 */
export const useExerciseSearch = (raw: SearchParams, enabled = true): ExerciseSearch => {
  const query = useDebounced(raw.query, SEARCH_DEBOUNCE_MS);
  // Callers pass fresh arrays each render: compare chips by value.
  const muscleKey = raw.muscle.join(",");
  const gearKey = raw.equipment.join(",");
  const params = useMemo<SearchParams>(
    () => ({ query, muscle: muscleKey ? muscleKey.split(",") : [], equipment: gearKey ? gearKey.split(",") : [] }),
    [query, muscleKey, gearKey],
  );
  const key = searchKey(params);
  const [pages, setPages] = useState<SearchPages | null>(() => cache.get(key, Date.now()));
  const [status, setStatus] = useState<SearchStatus>(pages ? "ready" : "loading");
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const inflight = useRef<AbortController | null>(null);
  const keyRef = useRef(key);
  keyRef.current = key;

  const fetchFirst = useCallback(
    async (forKey: string, p: SearchParams) => {
      inflight.current?.abort();
      const ctrl = new AbortController();
      inflight.current = ctrl;
      try {
        const page = await listExercises({ ...p, limit: PAGE_SIZE }, ctrl.signal);
        if (ctrl.signal.aborted || keyRef.current !== forKey) return;
        const next = mergePage(null, page, Date.now());
        rememberItems(page.items);
        cache.set(forKey, next);
        setPages(next);
        setStatus("ready");
      } catch (err) {
        if (ctrl.signal.aborted) return;
        logger.warn("exercise.search.failed", { message: errorMessage(err) });
        if (keyRef.current === forKey) setStatus("error");
      }
    },
    [],
  );

  useEffect(() => {
    if (!enabled) return;
    const hit = cache.get(key, Date.now());
    setLoadingMore(false);
    if (hit) {
      inflight.current?.abort();
      setPages(hit);
      setStatus("ready");
      return;
    }
    setStatus("loading");
    void fetchFirst(key, params);
  }, [enabled, key, params, fetchFirst]);

  useEffect(() => () => inflight.current?.abort(), []);

  const loadMore = useCallback(() => {
    if (!pages?.nextCursor || loadingMore || status !== "ready") return;
    const forKey = key;
    setLoadingMore(true);
    listExercises({ ...params, cursor: pages.nextCursor, limit: PAGE_SIZE })
      .then((page) => {
        if (keyRef.current !== forKey) return;
        rememberItems(page.items);
        setPages((prev) => {
          const next = mergePage(prev, page, Date.now());
          cache.set(forKey, next);
          return next;
        });
      })
      .catch((err: unknown) => logger.warn("exercise.search.more_failed", { message: errorMessage(err) }))
      .finally(() => keyRef.current === forKey && setLoadingMore(false));
  }, [pages, loadingMore, status, key, params]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    cache.drop(key);
    await fetchFirst(key, params);
    setRefreshing(false);
  }, [key, params, fetchFirst]);

  return {
    items: pages?.items ?? [],
    total: pages?.total ?? 0,
    status,
    loadingMore,
    refreshing,
    hasMore: Boolean(pages?.nextCursor),
    settledQuery: query,
    loadMore,
    refresh,
  };
};
