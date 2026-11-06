import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useState } from "react";

import { errorMessage, logger } from "@/lib/logger";

import { parseRecent, pushRecent } from "./search-state";

const KEY = "mirra.exercise_recent_searches";

/** Device-local only; wiped with the rest of local data on sign-out. */
export const clearRecentSearches = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(KEY);
  } catch (err) {
    logger.warn("exercise.recent.clear_failed", { message: errorMessage(err) });
  }
};

/** Last 6 searches the user acted on (opened or added a result). */
export const useRecentSearches = () => {
  const [recent, setRecent] = useState<readonly string[]>([]);

  useEffect(() => {
    let alive = true;
    SecureStore.getItemAsync(KEY)
      .then((raw) => alive && setRecent(parseRecent(raw)))
      .catch((err: unknown) => logger.warn("exercise.recent.read_failed", { message: errorMessage(err) }));
    return () => {
      alive = false;
    };
  }, []);

  const remember = useCallback((query: string) => {
    setRecent((prev) => {
      const next = pushRecent(prev, query);
      if (next.join("|") !== prev.join("|")) {
        SecureStore.setItemAsync(KEY, JSON.stringify(next)).catch((err: unknown) =>
          logger.warn("exercise.recent.write_failed", { message: errorMessage(err) }),
        );
      }
      return next;
    });
  }, []);

  return { recent, remember };
};
