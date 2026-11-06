import { Plus, SearchX } from "lucide-react-native";
import type { ReactNode } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { ScrimGradient } from "@/features/checkin/ScrimGradient";
import type { PlanExercise } from "@/lib/api";
import { color, font, radius, space } from "@/theme/tokens";

import { entryForPlanExercise, thumbSource } from "./catalog";

export const SectionLabel = ({ left, right, tone = "muted" }: { readonly left: string; readonly right?: string; readonly tone?: "muted" | "lime" }) => (
  <View style={styles.section}>
    <Text style={styles.label}>{left}</Text>
    {right ? <Text style={[styles.right, tone === "lime" ? styles.rightLime : null]}>{right}</Text> : null}
  </View>
);

type TodayProps = {
  readonly title: string;
  readonly exercises: readonly PlanExercise[];
  readonly onOpen: (e: PlanExercise) => void;
  readonly onAdd: () => void;
};

/** S25b "For today": tall photo cards for the session's lifts + an add card. */
export const TodayRow = ({ title, exercises, onOpen, onAdd }: TodayProps) => (
  <View style={styles.today}>
    <SectionLabel left="For today" right={title} tone="lime" />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.cards}>
      {exercises.map((e) => {
        const entry = entryForPlanExercise(e);
        return (
          <Pressable
            key={e.id}
            accessibilityRole="button"
            accessibilityLabel={`Open ${e.name} from today`}
            onPress={() => onOpen(e)}
            style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}
          >
            <Image source={thumbSource(entry.thumb)} style={StyleSheet.absoluteFill} resizeMode="cover" />
            <ScrimGradient id={`today-card-${e.id}`} />
            <View style={styles.cardBody}>
              <Text style={styles.cardName} numberOfLines={2}>
                {e.name}
              </Text>
              <View style={styles.sets}>
                <Text style={styles.setsText}>
                  {e.targetSets} × {e.targetReps}
                </Text>
              </View>
            </View>
          </Pressable>
        );
      })}
      <Pressable accessibilityRole="button" accessibilityLabel="Add exercise to today" onPress={onAdd} style={[styles.card, styles.addCard]}>
        <Plus size={22} color={color.primaryFixed} />
        <Text style={styles.addText}>Add</Text>
      </Pressable>
    </ScrollView>
  </View>
);

type EmptyProps = { readonly onClear: () => void; readonly title?: string; readonly body?: string; readonly action?: string; readonly icon?: ReactNode };

/** S25b no-results / error state. */
export const HubEmpty = ({ onClear, title = "No matches", body = "Try a muscle or a piece of equipment.", action = "Clear filters", icon }: EmptyProps) => (
  <View style={styles.empty} accessibilityLiveRegion="polite">
    <View style={styles.emptyIcon}>{icon ?? <SearchX size={26} color={color.onSurfaceVariant} />}</View>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyBody}>{body}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={action} onPress={onClear} style={styles.emptyBtn}>
      <Text style={styles.emptyBtnText}>{action}</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
  section: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  label: {
    fontFamily: font.labelBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.88,
    textTransform: "uppercase",
    color: color.onSurfaceVariant,
  },
  right: { fontFamily: font.body, fontSize: 12, color: color.onSurfaceVariant },
  rightLime: { fontFamily: font.label, color: color.primaryFixed },
  today: { marginBottom: space.lg },
  bleed: { marginHorizontal: -space.margin },
  cards: { gap: 12, paddingHorizontal: space.margin },
  card: {
    width: 140,
    height: 176,
    overflow: "hidden",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerHigh,
  },
  cardBody: { position: "absolute", left: 12, right: 12, bottom: 12, gap: 8 },
  cardName: { fontFamily: font.label, fontSize: 14, lineHeight: 18, color: color.onSurface },
  sets: { alignSelf: "flex-start", borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: color.primaryFixed },
  setsText: { fontFamily: font.labelBold, fontSize: 12, color: color.onPrimaryFixed },
  addCard: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderStyle: "dashed",
    borderColor: color.outlineVariant,
    backgroundColor: color.surfaceContainerLow,
  },
  addText: { fontFamily: font.label, fontSize: 14, color: color.onSurface },
  empty: { alignItems: "center", paddingVertical: space.xl, gap: 10 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  emptyTitle: { fontFamily: font.headlineSemi, fontSize: 18, lineHeight: 24, color: color.onSurface },
  emptyBody: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.onSurfaceVariant, textAlign: "center" },
  emptyBtn: { marginTop: 4, height: 40, paddingHorizontal: 18, borderRadius: radius.full, justifyContent: "center", backgroundColor: color.surfaceContainerHigh },
  emptyBtnText: { fontFamily: font.label, fontSize: 14, color: color.onSurface },
});
