import { create } from "zustand";

import { getBadges, type BadgesResponse } from "@/lib/api";

type BadgeStoreState = {
  readonly data: BadgesResponse | null;
  /** True after a failed load (cached data, if any, stays). Lets s61 show retry instead of a spinner. */
  readonly failed: boolean;
  readonly load: () => Promise<void>;
  readonly clear: () => void;
};

export const useBadgeStore = create<BadgeStoreState>((set) => ({
  data: null,
  failed: false,
  load: async () => {
    try {
      const data = await getBadges();
      set({ data, failed: false });
    } catch {
      /* keep cached badges offline */
      set({ failed: true });
    }
  },
  clear: () => set({ data: null, failed: false }),
}));
