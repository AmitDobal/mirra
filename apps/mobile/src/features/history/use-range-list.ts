import { useCallback, useEffect, useRef, useState } from "react";

import { errorMessage, logger } from "@/lib/logger";

import { isMissingRoute, mergePages } from "./hub-model";

type Page<T> = { readonly items: readonly T[]; readonly nextCursor?: string | null };
type Cached<T> = { readonly items: readonly T[]; readonly cursor: string | null };

/** Last good answer per list and window, for the app run: instant repaint and offline rows. */
const cache = new Map<string, Cached<{ readonly id: string }>>();

type State<T> = {
  readonly key: string;
  readonly items: readonly T[];
  readonly cursor: string | null;
  readonly loading: boolean;
  /** The request failed and there is nothing to show. */
  readonly failed: boolean;
  /** The request failed but cached rows are on screen. */
  readonly offline: boolean;
};

const initial = <T extends { readonly id: string }>(key: string): State<T> => {
  const hit = cache.get(key) as Cached<T> | undefined;
  return { key, items: hit?.items ?? [], cursor: hit?.cursor ?? null, loading: !hit, failed: false, offline: false };
};

/**
 * One History hub list for one date window (spec r6-discoverability §5). Fetches when
 * `enabled` (its filter is on screen), keeps the last good rows on a failure (offline), and
 * treats a route the API does not have yet (404, AMI-236 not merged) as an empty list. A slow
 * answer for an old window never overwrites a newer one. No retry loop: `reload` is a tap.
 */
export const useRangeList = <T extends { readonly id: string }>(
  kind: string,
  range: { readonly from: string; readonly to: string },
  enabled: boolean,
  fetchPage: (range: { readonly from: string; readonly to: string }, cursor: string | null) => Promise<Page<T>>,
) => {
  const key = `${kind}|${range.from}|${range.to}`;
  const [state, setState] = useState<State<T>>(() => initial<T>(key));
  const seq = useRef(0);
  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;
  const { from, to } = range;

  const run = useCallback(
    async (cursor: string | null) => {
      const mine = ++seq.current;
      setState((s) => (s.key === key ? { ...s, loading: true, failed: false } : { ...initial<T>(key), loading: true }));
      try {
        const page = await fetchRef.current({ from, to }, cursor).catch((err: unknown) => {
          if (isMissingRoute(err)) return { items: [], nextCursor: null } as Page<T>;
          throw err;
        });
        if (mine !== seq.current) return;
        setState((s) => {
          const items = cursor ? mergePages(s.key === key ? s.items : [], page.items) : [...page.items];
          const next = page.nextCursor ?? null;
          cache.set(key, { items, cursor: next });
          return { key, items, cursor: next, loading: false, failed: false, offline: false };
        });
      } catch (err) {
        if (mine !== seq.current) return;
        logger.warn("history.hub_list_failed", { kind, message: errorMessage(err) });
        setState((s) => {
          const items = s.key === key ? s.items : [];
          return { key, items, cursor: s.key === key ? s.cursor : null, loading: false, failed: items.length === 0, offline: items.length > 0 };
        });
      }
    },
    [key, kind, from, to],
  );

  useEffect(() => {
    if (enabled) void run(null);
  }, [enabled, run]);

  const current = state.key === key ? state : initial<T>(key);
  return {
    items: current.items,
    loading: current.loading,
    failed: current.failed,
    offline: current.offline,
    hasMore: current.cursor !== null,
    loadMore: () => (current.cursor && !current.loading ? void run(current.cursor) : undefined),
    reload: () => void run(null),
  };
};
