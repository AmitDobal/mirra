import { Check, Footprints, Zap, type LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { color, font, radius, type } from "@/theme/tokens";

import type { PaceId } from "../../types";

const ICONS: Record<PaceId, LucideIcon> = { steady: Footprints, aggressive: Zap };
const IDS: readonly PaceId[] = ["steady", "aggressive"];

type Props = {
  readonly labels: Record<PaceId, string>;
  /** Engine ETA per pace ("Feb 25"); null hides the date. */
  readonly etas: Record<PaceId, string | null>;
  readonly selected: PaceId | null;
  readonly onPick: (id: PaceId) => void;
};

/** Stitch s06f: two 176 pt tiles, icon disc, label and the goal-engine ETA in lime. */
export const PaceTiles = ({ labels, etas, selected, onPick }: Props) => (
  <View accessibilityRole="radiogroup" style={styles.row}>
    {IDS.map((id) => {
      const on = selected === id;
      const Icon = ICONS[id];
      const eta = etas[id];
      return (
        <Pressable
          key={id}
          accessibilityRole="radio"
          accessibilityLabel={eta ? `${labels[id]}, ${eta}` : labels[id]}
          accessibilityState={{ selected: on, checked: on }}
          onPress={() => onPick(id)}
          style={({ pressed }) => [styles.tile, on ? styles.on : null, pressed ? styles.pressed : null]}
        >
          <View style={styles.top}>
            <View style={[styles.disc, on ? styles.discOn : null]}>
              <Icon size={22} color={on ? color.onPrimaryFixed : color.onSurfaceVariant} />
            </View>
            {on ? (
              <View style={styles.badge}>
                <Check size={13} color={color.onPrimaryFixed} strokeWidth={3} />
              </View>
            ) : null}
          </View>
          <Text style={styles.label}>{labels[id]}</Text>
          {eta ? <Text style={styles.eta}>{eta}</Text> : null}
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 16 },
  tile: {
    flex: 1,
    height: 176,
    padding: 16,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  on: { borderWidth: 2, borderColor: color.primaryFixed, backgroundColor: color.surfaceContainerHigh },
  pressed: { transform: [{ scale: 0.98 }] },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  disc: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  discOn: { backgroundColor: color.primaryFixed },
  badge: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryFixed,
  },
  label: { marginTop: 16, fontFamily: font.headlineSemi, fontSize: 16, lineHeight: 24, color: color.onSurface },
  eta: {
    marginTop: 4,
    fontFamily: font.display,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    color: color.primaryFixed,
  },
});
