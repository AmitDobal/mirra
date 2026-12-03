import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import {
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from "@expo-google-fonts/space-grotesk";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AiLimitSheet } from "@/features/you/AiLimitSheet";
import { getAuthUserId, hydrateAuthSession, requireSignedInUser } from "@/lib/auth";
import { useAttendancePing } from "@/lib/attendance-ping";
import { ensureMirraDb } from "@/lib/local";
import { configurePurchases } from "@/lib/purchases";
import { useCreditsStore } from "@/stores/credits-store";
import { useMeStore } from "@/stores/me-store";
import { color } from "@/theme/tokens";
import { transition } from "@/ui/nav";

void SplashScreen.preventAutoHideAsync();

const RootLayout = () => {
  const [bootSettled, setBootSettled] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });

  useEffect(() => {
    void (async () => {
      try {
        await ensureMirraDb();
      } catch (error: unknown) {
        console.warn("[mirra] ensureMirraDb failed", error);
      }
      // Session must hydrate after DB (reassign rows) and before any routing UI.
      try {
        await hydrateAuthSession();
      } catch (error: unknown) {
        console.warn("[mirra] hydrateAuthSession failed", error);
      }
      try {
        await useMeStore.getState().hydrate();
      } catch (error: unknown) {
        console.warn("[mirra] me-store hydrate failed", error);
      }
      try {
        await useCreditsStore.getState().hydrate();
      } catch (error: unknown) {
        console.warn("[mirra] credits-store hydrate failed", error);
      }
      try {
        // AMI-218: only a real signed-in id goes to RevenueCat (dev ids would pool purchases).
        await configurePurchases(requireSignedInUser() ? getAuthUserId() : null);
      } catch (error: unknown) {
        console.warn("[mirra] configurePurchases failed", error);
      } finally {
        setBootSettled(true);
      }
    })();
  }, []);

  const fontsReady = fontsLoaded || Boolean(fontError);
  const appReady = fontsReady && bootSettled;
  useAttendancePing(appReady);

  useEffect(() => {
    if (appReady) {
      void SplashScreen.hideAsync();
    }
  }, [appReady]);

  if (!appReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView
        className="flex-1 bg-background"
        style={styles.root}
      >
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: color.background },
            ...transition("push"),
          }}
        >
          {/* Boot gate / funnel / tabs are mode swaps: no animation, no fade flash. */}
          <Stack.Screen name="index" options={transition("root")} />
          <Stack.Screen name="(onboarding)" options={transition("root")} />
          <Stack.Screen name="(tabs)" options={transition("root")} />
          <Stack.Screen name="workout" options={transition("session")} />
          <Stack.Screen name="templates" options={transition("push")} />
          <Stack.Screen name="goal" options={transition("push")} />
          <Stack.Screen name="details" options={transition("push")} />
        </Stack>
        <AiLimitSheet />
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.background,
  },
});

export default RootLayout;
