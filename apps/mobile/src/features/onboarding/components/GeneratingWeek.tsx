import { Clock, Dumbbell } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { onboardingMotionCopy } from "@/content/onboarding-motion";
import { color, font, radius, space, type } from "@/theme/tokens";

import { dayChips, equipmentChipLabel } from "../motion/generating-progress";
import type { EquipmentId } from "../types";

type GeneratingWeekProps = {
  readonly trainingDays: readonly boolean[];
  readonly equipment: readonly EquipmentId[];
  readonly sessionMinutes: number;
};

/** S11b: seven LIFT / REST chips + equipment and session chips, all from the user's answers. */
export const GeneratingWeek = ({ trainingDays, equipment, sessionMinutes }: GeneratingWeekProps) => {
  const c = onboardingMotionCopy.generating;
  const chips = dayChips(trainingDays, onboardingCopy.schedule.dayLetters);
  const kit = equipmentChipLabel(equipment, onboardingCopy.equipment.options, {
    joiner: c.joiner,
    more: c.more,
    fallback: c.noEquipment,
  });

  return (
    <View>
      <View style={styles.days}>
        {chips.map((d, i) => (
          <View key={i} style={[styles.day, d.lift ? styles.dayLift : styles.dayRest]}>
            <Text style={styles.dayLetter}>{d.letter}</Text>
            <Text style={[styles.dayTag, d.lift ? styles.tagLift : styles.tagRest]}>
              {d.lift ? c.lift : c.rest}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.params}>
        <View style={styles.param}>
          <Dumbbell size={16} color={color.onSurface} />
          <Text style={styles.paramText} numberOfLines={1}>
            {kit}
          </Text>
        </View>
        <View style={styles.param}>
          <Clock size={16} color={color.onSurface} />
          <Text style={styles.paramText}>{c.minutes(sessionMinutes)}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  days: {
    marginTop: space.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },
  day: {
    flex: 1,
    maxWidth: 44,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: radius.DEFAULT,
    backgroundColor: color.surfaceContainerLow,
  },
  dayLift: { borderColor: color.secondary },
  dayRest: { borderColor: color.surfaceContainerHigh },
  dayLetter: {
    fontFamily: font.labelBold,
    fontSize: type.labelMd.size,
    lineHeight: type.labelMd.size,
    color: color.onSurfaceVariant,
  },
  dayTag: {
    marginTop: space.xs,
    fontFamily: font.labelBold,
    fontSize: 10,
    lineHeight: 10,
    letterSpacing: 0.4,
  },
  tagLift: { color: color.secondary },
  tagRest: { color: color.onSurfaceVariant },
  params: {
    marginTop: space.md,
    flexDirection: "row",
    justifyContent: "center",
    gap: space.sm,
  },
  param: {
    flexShrink: 1,
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerHigh,
  },
  paramText: {
    flexShrink: 1,
    fontFamily: font.bodySemi,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurface,
  },
});
