import { Redirect, usePathname, type Href } from "expo-router";
import { useEffect, useLayoutEffect } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useOnboardingStore } from "@/features/onboarding";
import { useTabGuardHydration } from "@/features/onboarding/services/use-tab-hydration";
import { usePersonaStore } from "@/features/trainer";
import { getAuthUserId, hasSession, isPaywallSoftSkipped } from "@/lib/auth";
import {
  isEntitledStatus,
  resolveTabGuard,
} from "@/lib/auth/cold-start-route";
import {
  resolveEffectiveEntitlementStatus,
  syncEntitlementFromMeCache,
} from "@/lib/auth/tab-entitlement";
import { useEntitlementStore } from "@/stores/entitlement-store";
import { useMeStore } from "@/stores/me-store";
import { tone } from "@/theme/r5";
import { sx } from "@/theme/sx";
import { DockFlowContext } from "@/ui/kit/dock-flow";
import { dockZone } from "@/ui/kit/layout-model";
import { TabsStack } from "@/ui/nav";
import { TabDock } from "@/ui/TabDock";

const hideDock = (path: string) =>
  /log-meal|meal-snap|rebuild|compare|plan-chat|exercise-detail|\/guide$|\/coach$/.test(path);

/**
 * Tab shell with the pill dock (hidden on modal tab routes).
 * One inset rule (spec r5-revamp L-5): the dock has its own row under the stack, so tab
 * content ends where the dock starts and can never sit under it, at any scroll position.
 * Guard: session + onboarded (r6: free users get in; every AI entry opens the Pro sheet).
 * Never redirects on unhydrated state: cold deep links wait for /v1/me + SQLite (AMI-177).
 */
const TabsLayout = () => {
  const path = usePathname();
  const zone = dockZone(useSafeAreaInsets());
  const onboarded = useOnboardingStore((s) => s.completed);
  const zustandStatus = useEntitlementStore((s) => s.status);
  const meStatus = useMeStore((s) => s.me?.entitlement?.status);
  const cachedStatus = useMeStore((s) => s.cachedEntitlement?.status);
  const meEntitlement = meStatus ?? cachedStatus;
  const entitlementStatus = resolveEffectiveEntitlementStatus(
    zustandStatus,
    meEntitlement,
  );

  useLayoutEffect(() => {
    syncEntitlementFromMeCache();
  }, [zustandStatus, meEntitlement]);

  // Trainer persona: server wins on app start and after each sign-in (new session user).
  const sessionUserId = hasSession() ? getAuthUserId() : null;
  useEffect(() => {
    if (!sessionUserId || !onboarded) return;
    void usePersonaStore.getState().hydrate({ force: true });
  }, [sessionUserId, onboarded]);
  const session = hasSession();
  const entitled = isEntitledStatus(entitlementStatus);
  const devPaywallSkip = isPaywallSoftSkipped();
  // r6: free users get into the tabs, so only the onboarding flag needs the hydrated funnel.
  const needsHydration = session && !onboarded;
  const hydratedDest = useTabGuardHydration(needsHydration);
  const blocked = resolveTabGuard({
    hasSession: session,
    onboarded,
    entitled,
    devPaywallSkip,
    hydratedDest,
  });
  if (blocked === "pending") return <View style={sx("flex-1 bg-background")} />;
  if (blocked) return <Redirect href={blocked as Href} />;

  const showDock = !hideDock(path);

  return (
    <View style={sx("flex-1 bg-background")}>
      <DockFlowContext.Provider value={showDock}>
        <View style={sx("flex-1")}>
          <TabsStack />
        </View>
      </DockFlowContext.Provider>
      {showDock ? (
        <View style={[styles.dockRow, { height: zone.height }]}>
          <TabDock />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  dockRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: tone.hairline,
    backgroundColor: tone.canvas,
  },
});

export default TabsLayout;
