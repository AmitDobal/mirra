import { Check } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { haptics } from "@/lib/haptics";
import { color, font, radius, space, type } from "@/theme/tokens";

import type { TargetPaceView } from "../goal-preview";
import type { PaceId } from "../types";

type Props = {
  readonly pace: PaceId;
  readonly view: TargetPaceView;
  readonly onSelect: (pace: PaceId) => void;
  /** Minors only see Steady (guard, arch §2.5). */
  readonly showAggressive?: boolean;
};

/**
 * Stitch S06b pace block: "Pace" + "Target: ~N weeks" header, then Steady / Aggressive cards
 * (surface-container, 1.5 pt lime border when picked) with live engine rates (AMI-180).
 */
export const TargetPaceCards = ({ pace, view, onSelect, showAggressive = true }: Props) => {
  const c = onboardingCopy.target;
  const hints = c.paceHint[view.direction];
  const paces: readonly PaceId[] = showAggressive ? ["steady", "aggressive"] : ["steady"];

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.label}>{c.pace}</Text>
        {view.weeks !== null ? <Text style={styles.weeks}>{c.targetWeeks(view.weeks)}</Text> : null}
      </View>
      <View accessibilityRole="radiogroup" style={styles.row}>
        {paces.map((id) => {
          const on = pace === id;
          const rate = view.rates[id];
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={rate ? `${c[id]}, ${rate}` : c[id]}
              onPress={() => {
                haptics.select();
                onSelect(id);
              }}
              style={({ pressed }) => [styles.card, on ? styles.cardOn : styles.cardOff, pressed && styles.pressed]}
            >
              <View style={styles.titleRow}>
                <Text style={styles.title}>{c[id]}</Text>
                {on ? (
                  <View style={styles.radioOn}>
                    <Check size={12} color={color.onPrimaryFixed} strokeWidth={3} />
                  </View>
                ) : (
                  <View style={styles.radioOff} />
                )}
              </View>
              {rate ? <Text style={styles.rate}>{rate}</Text> : null}
              <Text style={styles.hint}>{hints[id]}</Text>
            </Pressable>
          );
        })}
      </View>
      {view.minor ? <Text style={styles.minor}>{c.minorPace}</Text> : null}
    </View>
  );
};

const small = { fontSize: type.bodySm.size, lineHeight: type.bodySm.line } as const;

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  label: { ...small, fontFamily: font.label, color: color.onSurfaceVariant },
  weeks: { ...small, fontFamily: font.label, color: color.onSurface },
  row: { flexDirection: "row", gap: space.md },
  card: { flex: 1, padding: 12, borderRadius: radius.DEFAULT, backgroundColor: color.surfaceContainer },
  cardOn: { borderWidth: 1.5, borderColor: color.primaryContainer },
  cardOff: { borderWidth: 1, borderColor: color.surfaceContainerHigh },
  pressed: { transform: [{ scale: 0.98 }] },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  title: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineSm.size,
    lineHeight: type.headlineSm.line,
    color: color.onSurface,
  },
  radioOn: {
    width: 20,
    height: 20,
    marginTop: 2,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryContainer,
  },
  radioOff: {
    width: 20,
    height: 20,
    marginTop: 2,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: color.surfaceContainerHighest,
  },
  rate: { ...small, marginTop: space.xs, fontFamily: font.label, color: color.secondary },
  hint: { ...small, marginTop: 12, fontFamily: font.body, color: color.onSurfaceVariant },
  minor: { ...small, fontFamily: font.body, color: color.onSurfaceVariant },
});
