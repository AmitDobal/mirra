import { router, useIsFocused } from "expo-router";
import { StyleSheet, View } from "react-native";

import { ENTRY } from "@/content/guide";
import { grid } from "@/theme/r5";
import { Button, Txt, Volt } from "@/ui/kit";

const toPaywall = () => router.push("/(onboarding)/paywall");

/**
 * A Pro-only screen opened by a free account (deep link or stale entry; spec
 * r6-discoverability §4): Volt, one line, `See plans`. Nothing else is drawn and no request
 * is sent. The entry points open the Pro sheet first, so this is the fallback, not the path.
 */
export const ProOnly = ({ line }: { readonly line: string }) => {
  const focused = useIsFocused();
  return (
    <View style={styles.root}>
      <Volt pose="idle" size={160} paused={!focused} />
      <Txt role="heading" header center>
        {line}
      </Txt>
      <Button label={ENTRY.seePlans} onPress={toPaywall} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "stretch", justifyContent: "center", gap: grid.x5 },
});
