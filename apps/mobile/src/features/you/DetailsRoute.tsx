import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";

import { getProfile, type LocalProfile } from "@/db";
import { useMeStore } from "@/stores/me-store";

import { DetailsScreen } from "./DetailsScreen";
import { buildProfileView, pickProfileSources } from "./profile-format";
import { useProfileEdit } from "./use-profile-edit";

/** Back with no history (cold deep link) goes to You, never out of the app. */
const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/you");
};

/**
 * Route `/details`. Same sources as You: `/v1/me` wins, local SQLite paints first and
 * covers offline. Saves go through `useProfileEdit`, so the rebuild prompt still shows on You.
 */
export const DetailsRoute = () => {
  const me = useMeStore((s) => s.me);
  const hydrateMe = useMeStore((s) => s.hydrate);
  const ensureMe = useMeStore((s) => s.ensureMe);
  const [local, setLocal] = useState<LocalProfile | null>(null);
  const edit = useProfileEdit();

  const reload = useCallback(async () => setLocal(await getProfile()), []);

  useEffect(() => {
    void (async () => {
      await hydrateMe();
      await reload();
      void ensureMe().catch(() => undefined);
    })();
  }, [ensureMe, hydrateMe, reload]);

  const { profile, prefs } = useMemo(() => pickProfileSources(me, local), [me, local]);
  const units = useMemo(() => buildProfileView(profile, prefs).units, [profile, prefs]);

  const save = useCallback(
    async (patch: Record<string, unknown>) => {
      const ok = await edit.save(patch);
      if (ok) void reload();
      return ok;
    },
    [edit, reload],
  );

  return <DetailsScreen units={units} profile={profile} prefs={prefs} onSave={save} onClose={goBack} />;
};
