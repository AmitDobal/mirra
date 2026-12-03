import type { TemplateLimits, WorkoutTemplate } from "@mirra/contracts";
import { create } from "zustand";

import { getCached, setCached } from "@/db";
import { deleteTemplate, duplicateTemplate, listTemplates, newTemplateKey, updateTemplate } from "@/lib/api/templates";
import { getAuthUserId } from "@/lib/auth/session";
import { errorMessage, logger } from "@/lib/logger";

import { FALLBACK_LIMITS, rowsFromTemplate, toExercises } from "./editor-model";
import { deleteSucceeded, templateErrorKind, templateErrorText } from "./template-errors";
import { atCap, sortTemplates } from "./template-view";

/** SQLite key (scoped per local user by the cache repo). */
const CACHE_KEY = "templates:list:v1";
const CACHE_TTL_MS = 30 * 86_400_000;
/** A focus within this window reuses the list (no refetch storm on tab hops). */
const FRESH_MS = 30_000;

type Cached = { readonly items: WorkoutTemplate[]; readonly limits: TemplateLimits };

type State = {
  readonly items: readonly WorkoutTemplate[];
  readonly limits: TemplateLimits;
  /** `error` = nothing to show at all; with a cached list the status stays `ready` + `offline`. */
  readonly status: "idle" | "loading" | "ready" | "error";
  /** The last fetch failed and the list on screen is the saved copy. */
  readonly offline: boolean;
  /** One line under the header (limit hit, delete failed). */
  readonly notice: string | null;
  /** Workout with a write in flight (duplicate, rename, delete): blocks a second tap. */
  readonly busyId: string | null;
  readonly hydrate: (opts?: { force?: boolean }) => Promise<void>;
  /** Insert or replace after a save; newest first. */
  readonly put: (t: WorkoutTemplate) => void;
  readonly remove: (id: string) => Promise<boolean>;
  readonly duplicate: (id: string) => Promise<WorkoutTemplate | null>;
  readonly rename: (id: string, name: string) => Promise<boolean>;
  /** True (and the limit line shows) when no more workouts fit. */
  readonly blockedByCap: () => boolean;
  readonly setNotice: (notice: string | null) => void;
};

let owner: string | null = null;
let fetchedAt = 0;
let inflight: Promise<void> | null = null;

const persist = (items: readonly WorkoutTemplate[], limits: TemplateLimits): void => {
  void setCached<Cached>(CACHE_KEY, { items: [...items], limits }, CACHE_TTL_MS).catch((err: unknown) =>
    logger.warn("templates.cache.write_failed", { message: errorMessage(err) }),
  );
};

export const useTemplatesStore = create<State>((set, get) => {
  const fail = (err: unknown, where: string): void => {
    const kind = templateErrorKind(err);
    logger.warn(`templates.${where}.failed`, { kind, message: errorMessage(err) });
    set({ busyId: null, notice: templateErrorText(kind, get().limits.maxTemplates) });
    // The list on screen is stale after a conflict or a missing row: pull the truth.
    if (kind === "conflict" || kind === "gone") void get().hydrate({ force: true });
  };

  const load = async (): Promise<void> => {
    const user = getAuthUserId();
    if (owner !== user) {
      // Account switch on the same phone: never show the other account's workouts.
      owner = user;
      fetchedAt = 0;
      set({ items: [], status: "idle", offline: false, notice: null });
    }
    if (get().status === "idle") {
      set({ status: "loading" });
      const cached = await getCached<Cached>(CACHE_KEY).catch(() => null);
      if (cached?.payload?.items && get().items.length === 0) {
        set({ items: cached.payload.items, limits: cached.payload.limits ?? FALLBACK_LIMITS, status: "ready" });
      }
    }
    try {
      const res = await listTemplates();
      if (owner !== user) return;
      fetchedAt = Date.now();
      set({ items: sortTemplates(res.items), limits: res.limits, status: "ready", offline: false });
      persist(res.items, res.limits);
    } catch (err) {
      logger.warn("templates.list.failed", { message: errorMessage(err) });
      const hasList = get().status === "ready";
      set(hasList ? { offline: true } : { status: "error" });
    }
  };

  return {
    items: [],
    limits: FALLBACK_LIMITS,
    status: "idle",
    offline: false,
    notice: null,
    busyId: null,

    hydrate: (opts) => {
      const fresh = owner === getAuthUserId() && Date.now() - fetchedAt < FRESH_MS && get().status === "ready";
      if (fresh && !opts?.force) return Promise.resolve();
      if (inflight) return inflight;
      if (get().status === "error") set({ status: "idle" });
      inflight = load().finally(() => {
        inflight = null;
      });
      return inflight;
    },

    put: (t) => {
      const items = sortTemplates([t, ...get().items.filter((x) => x.id !== t.id)]);
      set({ items, status: "ready", notice: null });
      persist(items, get().limits);
    },

    remove: async (id) => {
      if (get().busyId) return false;
      const before = get().items;
      // Optimistic: the card leaves now; a real failure puts it back.
      set({ busyId: id, notice: null, items: before.filter((t) => t.id !== id) });
      try {
        await deleteTemplate(id);
      } catch (err) {
        if (!deleteSucceeded(err)) {
          set({ items: before });
          fail(err, "delete");
          return false;
        }
      }
      set({ busyId: null });
      persist(get().items, get().limits);
      return true;
    },

    duplicate: async (id) => {
      if (get().busyId || get().blockedByCap()) return null;
      set({ busyId: id, notice: null });
      try {
        const copy = await duplicateTemplate(id, undefined, newTemplateKey("tpl-dup"));
        set({ busyId: null });
        get().put(copy);
        return copy;
      } catch (err) {
        fail(err, "duplicate");
        return null;
      }
    },

    rename: async (id, name) => {
      const current = get().items.find((t) => t.id === id);
      const next = name.trim();
      if (!current || !next || get().busyId) return false;
      if (next === current.name) return true;
      set({ busyId: id, notice: null });
      try {
        const saved = await updateTemplate(id, {
          name: next,
          exercises: toExercises(rowsFromTemplate(current)),
          version: current.version,
        });
        set({ busyId: null });
        get().put(saved);
        return true;
      } catch (err) {
        fail(err, "rename");
        return false;
      }
    },

    blockedByCap: () => {
      const { items, limits } = get();
      if (!atCap(items.length, limits.maxTemplates)) return false;
      set({ notice: templateErrorText("limit", limits.maxTemplates) });
      return true;
    },

    setNotice: (notice) => set({ notice }),
  };
});
