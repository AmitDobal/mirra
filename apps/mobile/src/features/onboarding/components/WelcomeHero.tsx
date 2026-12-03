import { useEffect, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";

import { brandCopy } from "@/content/onboarding-v3/brand";
import { grid } from "@/theme/r5";
import { Enter, Txt, Volt } from "@/ui/kit";
import { staggerTotal } from "@/ui/motion/motion-tokens";

/** Volt is 220 pt on a regular phone and shrinks on short screens (iPhone SE) so nothing clips. */
const voltSize = (height: number): number => (height < 700 ? 160 : 220);

/**
 * Welcome (r5, spec docs/02-design/r5-revamp.md §8): Volt the trainer and one display
 * line. Volt rises in, the line follows, then Volt hops once to say hi. The headline is
 * the screen header for screen readers; Volt is decorative beside it.
 */
/** Two sentences read as two lines (`Hi, I'm Volt.` / `Your coach.`) instead of an orphan word. */
const headline = brandCopy.welcome.bubble.replace(". ", ".\n");

export const WelcomeHero = () => {
  const { height } = useWindowDimensions();
  const [hi, setHi] = useState(0);

  useEffect(() => {
    const id = setTimeout(() => setHi(1), staggerTotal(2) + 120);
    return () => clearTimeout(id);
  }, []);

  return (
    <View style={styles.root}>
      <Enter index={0}>
        <Volt pose="idle" size={voltSize(height)} bump={hi} />
      </Enter>
      <Enter index={1} style={styles.copy}>
        <Txt role="display" header center>
          {headline}
        </Txt>
      </Enter>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", gap: grid.x6 },
  copy: { maxWidth: 320 },
});
