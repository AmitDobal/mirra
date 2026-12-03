import { ChevronLeft, X } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { grid, layout, radii, tone } from "@/theme/r5";

import { Txt } from "./Txt";

type Props = {
  /** Tab roots: big left title, no back button. Pushed screens: centred 17 pt title. */
  readonly title?: string;
  readonly variant?: "root" | "pushed" | "modal";
  readonly onBack?: () => void;
  /** VoiceOver name of the back / close button when the default (`Back`, `Close`) is not specific enough. */
  readonly backLabel?: string;
  /** One trailing control, 44 pt. */
  readonly trailing?: ReactNode;
};

/**
 * The one header row (spec r5-revamp §3.3). Fixed 44 pt row at the same y on every
 * screen: back / close left, title, one trailing control. Pass to `Screen header`.
 */
export const ScreenHeader = ({ title, variant = "pushed", onBack, backLabel, trailing }: Props) => {
  if (variant === "root") {
    return (
      <View style={styles.row}>
        <Txt role="title" header fit style={styles.flex}>
          {title}
        </Txt>
        {trailing}
      </View>
    );
  }
  const Icon = variant === "modal" ? X : ChevronLeft;
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={backLabel ?? (variant === "modal" ? "Close" : "Back")}
            onPress={onBack}
            style={({ pressed }) => [styles.round, pressed ? styles.pressed : null]}
          >
            <Icon size={22} color={tone.text} />
          </Pressable>
        ) : null}
      </View>
      <Txt role="subhead" header center fit style={styles.flex}>
        {title ?? ""}
      </Txt>
      <View style={[styles.side, styles.end]}>{trailing}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { minHeight: layout.tapMin, flexDirection: "row", alignItems: "center", gap: grid.x3 },
  flex: { flex: 1 },
  side: { minWidth: layout.tapMin, height: layout.tapMin, justifyContent: "center" },
  end: { alignItems: "flex-end" },
  round: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
});
