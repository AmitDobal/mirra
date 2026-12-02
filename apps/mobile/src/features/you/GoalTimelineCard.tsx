import { router } from "expo-router";
import { ChevronRight, Target } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { goalCopy } from "@/content/goal";
import { GoalChart } from "@/features/goal/chart/GoalChart";
import { goalCompact } from "@/features/goal/goal-v3";
import { GoalStatusPill } from "@/features/goal/GoalStatusPill";
import { useGoalView } from "@/features/goal/use-goal-view";
import { sx } from "@/theme/sx";
import { color, font, radius, space, type } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { PressCard } from "@/ui/visual/PressCard";

const c = goalCopy.card;
const openGoal = () => router.push("/goal");

type Props = {
  /** Top margin: S45 sits 12pt under the profile card; S46 follows the page subtitle. */
  readonly style?: StyleProp<ViewStyle>;
  /**
   * `card` S45/S46 summary + sparkline (default, You until AMI-213), `tile` s55 half-width
   * Goal tile next to Weight, `row` s70 one-line row (`75 kg · Feb 18` + status).
   */
  readonly variant?: "card" | "tile" | "row";
};

/**
 * Goal summary that opens S44/S57 `/goal`. Hidden for users without a goal plan (not onboarded);
 * the tile keeps its slot while loading so the s55 twin row doesn't jump.
 */
export const GoalTimelineCard = ({ style, variant = "card" }: Props) => {
  const { view, status, data } = useGoalView();
  if (view.layout === "empty" && status !== "loading") return null;
  const loading = view.layout === "empty";
  const compact = goalCompact(data, view);
  const a11y = loading ? c.loading : `${c.title}. ${compact.line}. ${view.status.label}`;
  const pill = loading ? null : <GoalStatusPill label={view.status.label} tone={view.status.tone} />;

  if (variant === "tile") {
    return (
      <PressCard
        accessibilityLabel={a11y}
        onPress={loading ? undefined : openGoal}
        outerStyle={[sx("flex-1"), style]}
        style={sx("min-h-[130px] flex-1 justify-between rounded-md border border-surface-container-high bg-surface-container-low p-space-md")}
      >
        <View style={sx("flex-row items-center justify-between gap-1")}>
          <CapsLabel style={sx("text-outline")}>{goalCopy.v3.tileTitle}</CapsLabel>
          <View style={sx("flex-row items-center gap-1")}>
            {pill}
            <ChevronRight size={14} color={color.outline} />
          </View>
        </View>
        <View style={sx("flex-row items-end justify-between gap-space-sm")}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.tileDate}>
            {loading ? "—" : (compact.date ?? "—")}
          </Text>
          {view.chart ? (
            <View style={styles.wedge}>
              <GoalChart data={view.chart.data} variant="spark" etaWeeks={view.chart.etaWeeks} height={22} accessibilityLabel={view.chart.a11y} />
            </View>
          ) : null}
        </View>
      </PressCard>
    );
  }

  if (variant === "row") {
    return (
      <PressCard
        accessibilityLabel={a11y}
        onPress={loading ? undefined : openGoal}
        outerStyle={style}
        style={sx("flex-row items-center justify-between gap-3 rounded-md border border-surface-container-high bg-surface-container-low p-space-md")}
      >
        <View style={sx("min-w-0 flex-1 flex-row items-center gap-3")}>
          <View style={sx("h-10 w-10 items-center justify-center rounded-full bg-secondary-container")}>
            <Target size={20} color={color.secondary} />
          </View>
          <Text numberOfLines={1} style={sx("min-w-0 flex-1 font-headline-semi text-headline-sm text-on-surface")}>
            {loading ? c.loading : compact.line}
          </Text>
        </View>
        <View style={sx("flex-row items-center gap-1.5")}>
          {pill}
          <ChevronRight size={20} color={color.outline} />
        </View>
      </PressCard>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={loading ? c.loading : `${c.title}. ${view.card.title}. ${view.card.sub}. ${view.status.label}`}
      accessibilityHint={c.a11y}
      disabled={loading}
      onPress={openGoal}
      style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}
    >
      <View style={styles.header}>
        <CapsLabel tone="lime">{c.title}</CapsLabel>
        <View style={styles.headerRight}>
          {pill}
          <ChevronRight size={16} color={color.onSurfaceVariant} />
        </View>
      </View>
      {loading ? (
        <Text style={styles.sub}>{c.loading}</Text>
      ) : (
        <>
          <Text numberOfLines={1} style={styles.title}>
            {view.card.title}
          </Text>
          {view.card.sub ? (
            <Text numberOfLines={1} style={styles.sub}>
              {view.card.sub}
            </Text>
          ) : null}
          {view.chart ? (
            <View style={styles.chart}>
              <GoalChart data={view.chart.data} variant="spark" etaWeeks={view.chart.etaWeeks} accessibilityLabel={view.chart.a11y} />
            </View>
          ) : null}
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  pressed: { opacity: 0.85 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 4 },
  title: {
    marginTop: 6,
    fontFamily: font.label,
    fontSize: type.headlineSm.size,
    lineHeight: type.headlineSm.line,
    color: color.onSurface,
  },
  sub: {
    marginTop: 2,
    fontFamily: font.body,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurfaceVariant,
  },
  chart: { marginTop: 12 },
  /** Stitch `text-[22px]` date on the s55 tile. */
  tileDate: {
    flexShrink: 1,
    fontFamily: font.headline,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    color: color.onSurface,
  },
  wedge: { width: 48, height: 22 },
});
