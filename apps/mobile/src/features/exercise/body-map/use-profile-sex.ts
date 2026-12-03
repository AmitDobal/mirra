import { useEffect } from "react";

import { usePersonSex } from "@/features/person/use-person-sex";
import { useMeStore } from "@/stores/me-store";
import type { ArtSex } from "@/ui/kit/person-art";

/**
 * Sex for the anatomy figures. Same rule as every other picture of the user (AMI-233/239,
 * `resolvePersonSex`): the server profile wins once loaded, so a change in You → Details
 * shows at once, and "Prefer not to say" (stored as unspecified) or unknown draws the man.
 * Before this the figures kept a known local sex over a server "unspecified" until relaunch.
 */
export const useProfileSex = (): ArtSex => {
  useEffect(() => {
    // Signed in on a new device: no local row; /me carries the onboarding sex.
    if (!useMeStore.getState().me) void useMeStore.getState().ensureMe().catch(() => undefined);
  }, []);
  return usePersonSex();
};
