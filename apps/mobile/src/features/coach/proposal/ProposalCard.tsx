import { CalendarDays, Check, Dumbbell, SlidersHorizontal, Utensils, type LucideIcon } from "lucide-react-native";
import { useMemo, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { planChatCopy } from "@/content/plan-chat";
import { color, font } from "@/theme/tokens";
import { useCheckPop } from "@/ui/motion";

import type { PlanProposal } from "../plan-chat-store";
import { ImpactChip, PairRow, RemovedChip } from "./MiniDiff";
import { ProposalActions } from "./ProposalActions";
import { buildProposalGroups, goalImpactLine, impactChip, type ProposalArea, type ProposalGroup } from "./proposal-model";

const AREA_ICON: Record<ProposalArea, LucideIcon> = {
  workout: Dumbbell,
  meal: Utensils,
  schedule: CalendarDays,
  prefs: SlidersHorizontal,
};

type Props = {
  readonly proposal: PlanProposal;
  readonly applying: boolean;
  readonly onApply: () => void;
  readonly onChange: () => void;
};

const GroupView = ({ group, impact }: { readonly group: ProposalGroup; readonly impact: ReactNode }) => {
  const Icon = AREA_ICON[group.area];
  return (
    <View style={styles.group}>
      <View>
        <View style={styles.head}>
          <Icon size={14} color={color.secondary} strokeWidth={2} />
          <Text style={styles.headText}>{group.title}</Text>
        </View>
        {group.subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {group.subtitle}
          </Text>
        ) : null}
      </View>
      {group.pairs.map((p) => (
        <PairRow key={p.key} pair={p} />
      ))}
      {group.removed.length > 0 || impact ? (
        <View style={styles.chips}>
          {group.removed.map((r) => (
            <RemovedChip key={r.key} label={r.label} />
          ))}
          {impact}
        </View>
      ) : null}
    </View>
  );
};

/** Stitch s65 proposal: caps group header, before → after mini cards, `−` chips, impact chip, actions. */
export const ProposalCard = ({ proposal, applying, onApply, onChange }: Props) => {
  const { status } = proposal;
  const groups = useMemo(
    () => buildProposalGroups({ items: proposal.items, changes: proposal.changes }, planChatCopy),
    [proposal.items, proposal.changes],
  );
  const line = goalImpactLine(proposal.goalImpact);
  const chip = impactChip(proposal.goalImpact, planChatCopy);
  const impact = chip && line ? <ImpactChip label={chip} line={line} /> : null;
  const pending = status === "pending";
  const muted = status === "dismissed" || status === "stale";
  // Check pop on the Applied chip the moment the status flips (hook lives here, chip mounts then).
  const pop = useCheckPop(status === "applied");

  return (
    <View accessibilityLabel={planChatCopy.card.title} style={[styles.card, muted && styles.muted]}>
      {status !== "pending" ? (
        <Animated.View style={[styles.status, status === "applied" && styles.statusApplied, status === "applied" && pop]}>
          {status === "applied" ? <Check size={12} color={color.onPrimaryFixed} strokeWidth={3} /> : null}
          <Text style={[styles.statusText, status === "applied" && styles.statusTextApplied]}>
            {planChatCopy.card.status[status]}
          </Text>
        </Animated.View>
      ) : null}
      {groups.map((g, i) => (
        <GroupView key={g.area} group={g} impact={i === groups.length - 1 ? impact : null} />
      ))}
      {groups.length === 0 && impact ? <View style={styles.chips}>{impact}</View> : null}
      {pending ? <ProposalActions applying={applying} onApply={onApply} onChange={onChange} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: "100%",
    gap: 14,
    padding: 16,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: color.primaryFixed,
    backgroundColor: color.surfaceContainerLow,
  },
  muted: { opacity: 0.6, borderColor: color.surfaceContainerHigh },
  group: { gap: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 6 },
  headText: { fontFamily: font.labelBold, fontSize: 11, lineHeight: 14, letterSpacing: 0.88, color: color.secondary },
  subtitle: { marginTop: 2, fontFamily: font.body, fontSize: 12, lineHeight: 16, color: color.onSurfaceVariant },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  status: {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 1,
    height: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: color.surfaceContainerHigh,
  },
  statusApplied: { backgroundColor: color.primaryFixed },
  statusText: { fontFamily: font.label, fontSize: 11, lineHeight: 14, color: color.onSurfaceVariant },
  statusTextApplied: { color: color.onPrimaryFixed },
});
