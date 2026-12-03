import { Check, Footprints, Zap, type LucideIcon } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { tone } from "@/theme/r5";
import { font, radius, type } from "@/theme/tokens";

import type { PaceId } from "../../types";

import { PickPressable } from "../PickPressable";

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
        <PickPressable
          selected={on}
          key={id}
          accessibilityRole="radio"
          accessibilityLabel={eta ? `${labels[id]}, ${eta}` : labels[id]}
          accessibilityState={{ selected: on, checked: on }}
          onPress={() => onPick(id)}
          style={[styles.tile, on ? styles.on : null]}
        >
          <View style={styles.top}>
            <View style={[styles.disc, on ? styles.discOn : null]}>
              <Icon size={22} color={on ? tone.onAccent : tone.textMuted} />
            </View>
            {on ? (
              <View style={styles.badge}>
                <Check size={13} color={tone.onAccent} strokeWidth={3} />
              </View>
            ) : null}
          </View>
          <Text style={styles.label}>{labels[id]}</Text>
          {eta ? <Text style={styles.eta}>{eta}</Text> : null}
        </PickPressable>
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
    borderWidth: 2,
    borderColor: tone.card,
    backgroundColor: tone.card,
  },
  on: { borderColor: tone.accent, backgroundColor: tone.cardRaised },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  disc: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.cardRaised,
  },
  discOn: { backgroundColor: tone.accent },
  badge: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.accent,
  },
  label: { marginTop: 16, fontFamily: font.headlineSemi, fontSize: 16, lineHeight: 24, color: tone.textBody },
  eta: {
    marginTop: 4,
    fontFamily: font.display,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    color: tone.accent,
  },
});
