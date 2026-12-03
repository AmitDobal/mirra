import { router, useIsFocused } from "expo-router";
import { StyleSheet, View } from "react-native";

import { GUIDE } from "@/content/guide";
import { layout } from "@/theme/r5";
import { Enter, Screen, ScreenHeader, Volt } from "@/ui/kit";
import { useColdBackFallback } from "@/ui/nav/use-cold-back";

import { GuideRows } from "./GuideRows";
import { openEntry } from "./open-entry";

const toYou = () => router.replace("/(tabs)/you");
const handleBack = () => {
  if (router.canGoBack()) router.back();
  else toYou();
};

/**
 * You → `How Mirra works` (spec r6-discoverability §3 re-open): the first-run guide as a
 * pushed screen. Same four rows, no footer button; Volt stands above them.
 */
export const GuideScreen = () => {
  const focused = useIsFocused();
  useColdBackFallback(toYou);
  return (
    <Screen header={<ScreenHeader title={GUIDE.screenTitle} onBack={handleBack} />}>
      <View style={styles.body}>
        <Enter index={0} style={styles.volt}>
          <Volt pose="idle" size={160} paused={!focused} />
        </Enter>
        <GuideRows onPick={openEntry} enterFrom={1} />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { gap: layout.section },
  volt: { alignItems: "center" },
});
