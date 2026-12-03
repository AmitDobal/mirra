import { useEffect, useState } from "react";

import { getProfile } from "@/db";
import { useOnboardingStore } from "@/features/onboarding/store";
import { useMeStore } from "@/stores/me-store";
import { resolvePersonSex, type ArtSex } from "@/ui/kit/person-art";

/** Last SQLite read, so later mounts start on the right picture (no flash of the other sex). */
let lastLocal: string | null = null;

/**
 * The sex every person picture follows (AMI-233): quiz draft while onboarding, then the
 * profile (server, else SQLite). Rule and fallbacks live in `resolvePersonSex`.
 */
export const usePersonSex = (): ArtSex => {
  const draftSex = useOnboardingStore((s) => s.sex);
  const completed = useOnboardingStore((s) => s.completed);
  const remote = useMeStore((s) => s.me?.profile?.sex);
  const [local, setLocal] = useState<string | null>(lastLocal);

  useEffect(() => {
    let alive = true;
    void getProfile()
      .then((p) => {
        lastLocal = p?.sex ?? null;
        if (alive) setLocal(lastLocal);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  return resolvePersonSex({ draft: { sex: draftSex, completed }, remote, local });
};
