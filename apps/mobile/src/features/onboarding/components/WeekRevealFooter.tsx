import { router } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import { brandCopy } from "@/content/onboarding-v3/brand";
import { color, font, space, type } from "@/theme/tokens";
import { Button } from "@/ui";

import { AFTER_WEEK_REVEAL } from "../funnel-steps";

const [LOOKS_GOOD, EDIT] = brandCopy.weekReveal.buttons;

/** S12c sticky footer: `Looks good` → S43c timeline; `Edit answers` link → quiz start. */
export const WeekRevealFooter = () => (
  <>
    <Button label={LOOKS_GOOD} onPress={() => router.push(AFTER_WEEK_REVEAL)} />
    <Pressable
      accessibilityRole="button"
      hitSlop={12}
      onPress={() => router.replace("/(onboarding)/goal")}
      style={styles.edit}
    >
      <Text style={styles.editText}>{EDIT}</Text>
    </Pressable>
  </>
);

const styles = StyleSheet.create({
  edit: { alignSelf: "center", marginTop: 12 - space.sm, paddingVertical: space.xs },
  editText: {
    fontFamily: font.label,
    fontSize: type.labelMd.size,
    lineHeight: type.labelMd.line,
    color: color.onSurfaceVariant,
  },
});
