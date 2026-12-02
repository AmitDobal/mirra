import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";

import { profileCopy } from "@/content/profile";
import { getCurrentPlan, getProfile, patchLocalProfile, type LocalPlan, type LocalProfile } from "@/db";
import type { LocalProfilePatch } from "@/db/repositories/profile-patch";
import { goalStore } from "@/features/goal/goal-store";
import { useBadgeStore } from "@/features/rank/badge-store";
import { useStrengthStore } from "@/features/strength";
import { useStreakStore } from "@/features/today/streak-store";
import type { MeEntitlement, MeUser } from "@/lib/api/me";
import { useCreditsStore } from "@/stores/credits-store";
import { useMeStore } from "@/stores/me-store";

import { buildProfileView, pickProfileSources } from "./profile-format";
import { persistTrainingLocation, toTrainingLocationId, type TrainingLocationId } from "./training-location";

/**
 * You tab data (unchanged sources since S41): `/v1/me` wins, local SQLite paints first / offline,
 * credits from the credits store, plan from SQLite. Pull-to-refresh forces every source.
 */
export const useYouData = () => {
  const [local, setLocal] = useState<LocalProfile | null>(null);
  const [plan, setPlan] = useState<LocalPlan | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [locationId, setLocationId] = useState<TrainingLocationId>("gym");
  const [locationSaving, setLocationSaving] = useState(false);

  const me = useMeStore((s) => s.me);
  const cachedUser = useMeStore((s) => s.cachedUser);
  const cachedEntitlement = useMeStore((s) => s.cachedEntitlement);
  const cachedAccounts = useMeStore((s) => s.cachedAccounts);
  const hydrateMe = useMeStore((s) => s.hydrate);
  const ensureMe = useMeStore((s) => s.ensureMe);
  const refreshMe = useMeStore((s) => s.refreshInBackground);

  const credits = useCreditsStore((s) => s.credits ?? s.cachedCredits);
  const creditsFetchedAt = useCreditsStore((s) => s.fetchedAt);
  const hydrateCredits = useCreditsStore((s) => s.hydrate);
  const ensureCredits = useCreditsStore((s) => s.ensureCredits);
  const refreshCredits = useCreditsStore((s) => s.refreshInBackground);

  const meUser: MeUser | null = me?.user ?? cachedUser;
  const entitlement: MeEntitlement | null = me?.entitlement ?? cachedEntitlement;
  const accounts = me?.accounts ?? cachedAccounts;
  // Server truth wins as a whole (fresh after every edit); local SQLite covers offline / first paint.
  const { profile, prefs } = useMemo(() => pickProfileSources(me, local), [me, local]);
  const view = useMemo(() => buildProfileView(profile, prefs), [profile, prefs]);
  const serverLocation = me?.preferences?.trainingLocation;

  const reloadLocal = useCallback(async () => {
    const [p, pl] = await Promise.all([getProfile(), getCurrentPlan()]);
    setLocal(p);
    setPlan(pl);
    setLocationId(toTrainingLocationId(p?.preferences?.trainingLocation ?? serverLocation));
  }, [serverLocation]);

  useEffect(() => {
    void (async () => {
      await Promise.all([hydrateMe(), hydrateCredits()]);
      await reloadLocal();
      refreshMe();
      refreshCredits();
      void ensureMe().catch(() => undefined);
      void ensureCredits().catch(() => undefined);
    })();
  }, [ensureCredits, ensureMe, hydrateCredits, hydrateMe, refreshCredits, refreshMe, reloadLocal]);

  // Mirror server values into SQLite so the next offline first paint matches (no quiz defaults).
  useEffect(() => {
    if (!me?.profile && !me?.preferences) return;
    void patchLocalProfile({ ...(me.profile ?? {}), ...(me.preferences ?? {}) } as LocalProfilePatch).catch(() => undefined);
  }, [me?.profile, me?.preferences]);

  useEffect(() => {
    if (serverLocation) setLocationId(toTrainingLocationId(serverLocation));
  }, [serverLocation]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        reloadLocal(),
        ensureMe({ force: true }),
        ensureCredits({ force: true }),
        useBadgeStore.getState().load(),
        useStrengthStore.getState().loadOverview(),
        useStreakStore.getState().load(),
        goalStore.getState().load(),
      ]);
    } catch {
      /* offline: keep the cache */
    } finally {
      setRefreshing(false);
    }
  }, [ensureCredits, ensureMe, reloadLocal]);

  /** Optimistic location pick; rolls back with an alert when the save fails (offline). */
  const pickLocation = useCallback(
    async (id: TrainingLocationId) => {
      if (id === locationId || locationSaving) return;
      const prev = locationId;
      setLocationId(id);
      setLocationSaving(true);
      try {
        await persistTrainingLocation(id);
        void ensureMe({ force: true }).catch(() => undefined);
      } catch {
        setLocationId(prev);
        Alert.alert(profileCopy.you.location, profileCopy.you.saveFailed);
      } finally {
        setLocationSaving(false);
      }
    },
    [ensureMe, locationId, locationSaving],
  );

  return {
    me,
    meUser,
    entitlement,
    accounts,
    profile,
    prefs,
    view,
    plan,
    credits,
    creditsFetchedAt,
    refreshing,
    refresh,
    reloadLocal,
    ensureMe,
    locationId,
    locationSaving,
    pickLocation,
  };
};
