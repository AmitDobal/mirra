import { create } from "zustand";

import {
  getNotificationPrefs,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  patchNotificationPrefs,
  type NotificationItem,
  type NotificationPrefs,
  type NotificationPrefsPatch,
} from "@/lib/api";

import { markAllIn, markReadIn } from "./alert-model";

type AlertsState = {
  readonly items: readonly NotificationItem[];
  readonly nextCursor: string | null;
  readonly unreadCount: number;
  readonly prefs: NotificationPrefs | null;
  readonly loading: boolean;
  /** `Load older` in flight (kept apart from `loading` so pull-to-refresh does not spin). */
  readonly loadingMore: boolean;
  readonly error: boolean;
  /** Session-only: Today soft-ask sheet already shown or answered. */
  readonly softAskShown: boolean;
  readonly hydrate: () => Promise<void>;
  readonly loadMore: () => Promise<void>;
  readonly markRead: (id: string) => void;
  readonly markAllRead: () => void;
  readonly updatePrefs: (patch: NotificationPrefsPatch) => Promise<void>;
  readonly enable: () => Promise<void>;
  readonly dismissSoftAsk: () => Promise<void>;
  readonly markSoftAskShown: () => void;
};

/** Soft ask is due until the user enables, disables or taps "Not now". */
export const selectSoftAskDue = (s: Pick<AlertsState, "prefs">): boolean =>
  s.prefs != null && s.prefs.inAppEnabled === null && s.prefs.softAskDismissedAt === null;

export const useAlertsStore = create<AlertsState>((set, get) => ({
  items: [],
  nextCursor: null,
  unreadCount: 0,
  prefs: null,
  loading: false,
  loadingMore: false,
  error: false,
  softAskShown: false,

  hydrate: async () => {
    set({ loading: true, error: false });
    try {
      const [page, prefs] = await Promise.all([getNotifications(), getNotificationPrefs()]);
      set({
        items: page.items,
        nextCursor: page.nextCursor,
        unreadCount: page.unreadCount,
        prefs,
        loading: false,
      });
    } catch {
      set({ loading: false, error: true });
    }
  },

  loadMore: async () => {
    const { nextCursor, loadingMore } = get();
    if (!nextCursor || loadingMore) return;
    set({ loadingMore: true });
    try {
      const page = await getNotifications(nextCursor);
      set((s) => {
        // A refresh can land between pages: never show a row twice.
        const seen = new Set(s.items.map((n) => n.id));
        return {
          items: [...s.items, ...page.items.filter((n) => !seen.has(n.id))],
          nextCursor: page.nextCursor,
          unreadCount: page.unreadCount,
          loadingMore: false,
        };
      });
    } catch {
      set({ loadingMore: false });
    }
  },

  markRead: (id) => {
    const before = get().items;
    const items = markReadIn(before, id, Date.now());
    if (items === before) return;
    set((s) => ({ items, unreadCount: Math.max(0, s.unreadCount - 1) }));
    void markNotificationRead(id).catch(() => void get().hydrate());
  },

  markAllRead: () => {
    if (get().unreadCount === 0) return;
    set((s) => ({ items: markAllIn(s.items, Date.now()), unreadCount: 0 }));
    // Offline / server error: refetch so the dots come back instead of lying.
    void markAllNotificationsRead().catch(() => void get().hydrate());
  },

  updatePrefs: async (patch) => {
    try {
      const prefs = await patchNotificationPrefs(patch);
      set({ prefs });
    } catch {
      /* keep the last known prefs; the toggle snaps back on next render */
    }
  },

  enable: async () => {
    await get().updatePrefs({ inAppEnabled: true });
    // The server drops a welcome row on first enable; refresh so the inbox shows it.
    await get().hydrate();
  },

  dismissSoftAsk: async () => {
    set({ softAskShown: true });
    if (get().prefs?.inAppEnabled === null) await get().updatePrefs({ softAskDismissed: true });
  },

  markSoftAskShown: () => set({ softAskShown: true }),
}));
